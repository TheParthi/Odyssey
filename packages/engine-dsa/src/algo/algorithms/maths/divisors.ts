import { intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit, fnNote, listViz } from './kit.js';

/** Basic Maths of the A2Z sheet, positions 49 and 51–56: factorial, divisors, primes, GCD, LCM. */

const S = String;

interface In {
  readonly n: number;
}
interface Two {
  readonly n1: number;
  readonly n2: number;
}

function oneNumber(lo: number, hi: number, note: string) {
  return {
    fields: [{ name: 'n', label: 'n', hint: `A whole number from ${S(lo)} to ${hi.toLocaleString('en-US')}.` }],
    limits: `${S(lo)} ≤ n ≤ ${hi.toLocaleString('en-US')}.${note}`,
    parse(raw: Readonly<Record<string, string>>) {
      const n = intValue(raw['n'], 'n', lo, hi);
      return n.ok ? { ok: true as const, input: { n: n.input } } : n;
    },
  };
}

const twoNumbers = {
  fields: [
    { name: 'n1', label: 'n1', hint: 'A whole number from 1 to 1,000.' },
    { name: 'n2', label: 'n2', hint: 'A whole number from 1 to 1,000.' },
  ],
  limits: '1 ≤ n1, n2 ≤ 1,000.',
  parse(raw: Readonly<Record<string, string>>) {
    const a = intValue(raw['n1'], 'n1', 1, 1000);
    if (!a.ok) return a;
    const b = intValue(raw['n2'], 'n2', 1, 1000);
    if (!b.ok) return b;
    return { ok: true as const, input: { n1: a.input, n2: b.input } };
  },
};

const CAP_NOTE = ' (The original allows up to 5,000; Odyssey stops at 1,000 so the brute-force trace stays short enough to step through.)';

// ───────────────────────────── Factorial ─────────────────────────────

const factBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Recursion straight from the definition',
  idea: 'n! = n × (n − 1)!, and 0! = 1! = 1. Write that rule as a function that calls itself. It is correct, but every pending call waits on the call stack, so it uses memory proportional to n.',
  listing: `function solve({ n }) {
  if (n <= 1) {
    return 1;
  }
  return n * solve({ n: n - 1 });
}`,
  syntaxLines: [4, 6],
  notes: [
    fnNote('returns n! (n factorial)'),
    N(2, 'Checks for the base case: n is 0 or 1.', 'Both 0! and 1! are 1, and the recursion has to stop somewhere.', 'n <= 1 covers both.', 'Stopping only at n === 1 would recurse forever for n = 0.', 'Every recursive function needs a base case.'),
    N(3, 'Returns 1 for the base case.', '0! = 1! = 1 by definition.', 'An early return ends this call.', 'Nothing else fits.', 'Base cases of products.'),
    N(5, 'Multiplies n by the factorial of n − 1, which a recursive call works out.', 'n! = n × (n − 1)! is the definition.', 'The call waits for solve(n − 1) to return, then multiplies.', 'A loop does the same multiplication without a waiting call stack (the optimal approach).', 'Recursive definitions: factorial, Fibonacci, tree sizes.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'n calls, each doing one multiplication, and up to n calls waiting on the stack at once.' },
  run({ n }, t) {
    const pending: number[] = [];
    const go = (k: number): number => {
      pending.push(k);
      t.emit('base?', 2, k <= 1 ? `Call with n = ${S(k)}: this is a base case.` : `Call with n = ${S(k)}: not a base case yet.`, listViz(pending, [pending.length - 1]), [['n', k], ['depth', pending.length]]);
      if (k <= 1) {
        t.emit('base', 3, `Return 1 from the call with n = ${S(k)}.`, listViz(pending, [pending.length - 1]), [['returns', 1]]);
        pending.pop();
        return 1;
      }
      t.emit('call', 5, `${S(k)}! needs ${S(k - 1)}! first: call again and wait.`, listViz(pending, [pending.length - 1]), [['n', k]]);
      const sub = go(k - 1);
      const out = k * sub;
      t.emit('multiply', 5, `Back in the call with n = ${S(k)}: ${S(k)} × ${S(sub)} = ${S(out)}.`, listViz(pending, [pending.length - 1]), [['returns', out]]);
      pending.pop();
      return out;
    };
    return go(n);
  },
};

export const factorial: AlgorithmDef<In, number> = {
  id: 'factorial',
  title: 'Factorial of a number',
  source: credit(908, 'Factorial of a given number', 49, 'factorial-of-a-given-number-i'),
  family: 'math',
  catalogueIds: ['t0908'],
  ...oneNumber(0, 10, ''),
  optimalName: 'Multiply up in a loop',
  approaches: [factBrute],
  listing: `function solve({ n }) {
  let product = 1;
  for (let k = 2; k <= n; k++) {
    product *= k;
  }
  return product;
}`,
  syntaxLines: [5, 7],
  notes: [
    fnNote('returns n! (n factorial)'),
    N(2, 'Starts the product at 1.', '1 is the empty product: it is the answer for n = 0 and n = 1, and multiplying by it changes nothing.', 'A let that grows in the loop.', 'Starting at 0 would make every product 0.', 'Accumulating a product.'),
    N(3, 'Runs k through 2, 3, …, n.', 'Multiplying by 1 changes nothing, so starting at 2 saves a pass.', 'A counting loop; for n < 2 it does not run at all.', 'Counting down from n gives the same product.', 'Products and sums over a range.'),
    N(4, 'Multiplies the product by k.', 'After the pass for k, product is k!.', 'product *= k multiplies in place.', 'Nothing simpler.', 'Running products.'),
    N(6, 'Returns n!, the finished product.', 'The loop has multiplied in every number from 2 to n.', 'A plain return of the value already computed.', 'Nothing else to compute.', 'End of an accumulation.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n − 1 multiplications and one running product; no call stack.' },
  run({ n }, t) {
    let product = 1;
    const used: number[] = [];
    t.emit('init', 2, 'product = 1 (the empty product).', listViz([1]), [['product', 1]]);
    for (let k = 2; ; k++) {
      t.emit('loop', 3, k <= n ? `k = ${S(k)} ≤ ${S(n)}: multiply it in.` : `k = ${S(k)} is past n = ${S(n)}: done.`, listViz(used.length > 0 ? used : [1]), [['k', k], ['product', product]]);
      if (k > n) break;
      product *= k;
      used.push(k);
      t.emit('multiply', 4, `product = ${S(product / k)} × ${S(k)} = ${S(product)}, which is ${S(k)}!.`, listViz(used, [used.length - 1]), [['product', product]]);
    }
    t.emit('return', 6, `Return ${S(n)}! = ${S(product)}.`, listViz(used.length > 0 ? used : [1]), [['answer', product]]);
    return product;
  },
  oracle: ({ n }) => [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800][n] ?? NaN,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n from 0 to 10, return n! — the product 1 × 2 × … × n. By definition 0! = 1.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'n! as a whole number.',
    intuition: 'Each factorial is the previous one times the next number, so keep one running product.',
    bruteForce: 'Recursion: n! = n × (n − 1)!, with 0! = 1! = 1.',
    optimal: 'A loop multiplying 2 × 3 × … × n into one variable.',
    edgeCases: ['n = 0 → 1, not 0.', 'n = 10 → 3,628,800; factorials grow fast, which is why n is capped.'],
    mistakes: ['Starting the product at 0.', 'A recursive version whose base case is only n === 1, which never stops for n = 0.'],
    hints: ['How is 5! related to 4!?', 'What should the product be before anything is multiplied in?'],
    interview: 'Mention overflow: 13! no longer fits in a 32-bit integer and 21! not in a 64-bit one.',
  },
  examples: [
    { name: 'n = 5', raw: { n: '5' }, why: 'A typical case: 120.' },
    { name: 'Zero', raw: { n: '0' }, why: '0! = 1: the loop never runs.' },
    { name: 'One', raw: { n: '1' }, why: 'Also 1; the recursion stops at once.' },
    { name: 'Largest', raw: { n: '10' }, why: 'The biggest allowed: 3,628,800.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 0, 10)) }),
};

// ───────────────────────────── Perfect number ─────────────────────────────

const perfectBrute: Approach<In, boolean> = {
  key: 'brute',
  name: 'Try every number below n',
  idea: 'Check every i from 1 to n − 1; add the ones that divide n. A perfect number equals that sum. Simple, but it tests n − 1 candidates.',
  listing: `function solve({ n }) {
  let sum = 0;
  for (let i = 1; i < n; i++) {
    if (n % i === 0) {
      sum += i;
    }
  }
  return sum === n;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    fnNote('decides whether n is a perfect number'),
    N(2, 'Starts the sum of proper divisors at 0.', 'Nothing has been found before the loop starts.', 'A let that grows in the loop.', 'Collecting the divisors in a list first would cost memory.', 'Accumulating a total.'),
    N(3, 'Tries every candidate i from 1 to n − 1.', 'Proper divisors are smaller than n, so every one of them is in that range.', 'A counting loop; for n = 1 it does not run.', 'Stopping at n / 2 halves the work; stopping at √n does far better (the optimal approach).', 'Exhaustive search over a small range.'),
    N(4, 'Checks whether i divides n.', 'Only divisors count towards the sum.', 'n % i === 0 means no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(5, 'Adds the divisor to the sum.', 'The sum collects all proper divisors.', 'sum += i adds the divisor to the total.', 'Nothing simpler.', 'Summing matches.'),
    N(8, 'Answers whether the sum equals n.', 'That is the definition of a perfect number.', 'Number comparison.', 'Nothing else needed.', 'Checking a definition.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n − 1 remainder tests and one running sum.' },
  run({ n }, t) {
    let sum = 0;
    const found: number[] = [];
    t.emit('init', 2, 'sum = 0: nothing added yet.', listViz([0]), [['sum', 0]]);
    t.emit('loop', 3, n > 1 ? `Try every i from 1 to ${S(n - 1)}.` : 'n = 1: there is no number below it to try.', listViz([0]), [['n', n]]);
    for (let i = 1; i < n; i++) {
      const hit = n % i === 0;
      t.emit('test', 4, hit ? `${S(n)} % ${S(i)} = 0: ${S(i)} divides n.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz(found.length > 0 ? found : [0]), [['i', i], ['sum', sum]]);
      if (hit) {
        sum += i;
        found.push(i);
        t.emit('add', 5, `The running sum is now ${S(sum)}.`, listViz(found, [found.length - 1]), [['sum', sum]]);
      }
    }
    const ok = sum === n;
    t.emit('return', 8, ok ? `The divisors add up to ${S(sum)} = n: perfect.` : `The divisors add up to ${S(sum)}, not ${S(n)}: not perfect.`, listViz(found.length > 0 ? found : [0]), [['answer', ok]]);
    return ok;
  },
};

export const perfectNumber: AlgorithmDef<In, boolean> = {
  id: 'perfect-number',
  title: 'Is the number perfect?',
  source: credit(745, 'Check for Perfect Number', 51, 'check-for-perfect-number'),
  family: 'math',
  catalogueIds: ['t0745'],
  ...oneNumber(1, 1000, CAP_NOTE),
  optimalName: 'Divisor pairs up to √n',
  approaches: [perfectBrute],
  listing: `function solve({ n }) {
  if (n === 1) {
    return false;
  }
  let sum = 1;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) {
      sum += i;
      if (i !== n / i) {
        sum += n / i;
      }
    }
  }
  return sum === n;
}`,
  syntaxLines: [4, 11, 12, 13, 15],
  notes: [
    fnNote('decides whether n is a perfect number'),
    N(2, 'Handles n = 1 on its own.', '1 has no proper divisors (sum 0), but the code below starts the sum at 1.', 'A strict equality test.', 'Starting the sum at 0 and the loop at 1 would need the pair n / 1 = n excluded instead.', 'Guarding a shortcut that is wrong for the smallest input.'),
    N(3, 'Answers false for n = 1.', 'Its proper-divisor sum is 0, not 1.', 'An early return ends the function here.', 'Nothing else fits.', 'Special cases at the top.'),
    N(5, 'Starts the sum at 1.', '1 divides every n > 1 and is a proper divisor; its partner n itself is not, so it is added alone.', 'A let that grows in the loop.', 'Looping from 1 would add n as 1\'s partner by mistake.', 'Seeding a sum with a known term.'),
    N(6, 'Tries i from 2 while i × i ≤ n.', 'Divisors come in pairs (i, n / i), and the smaller of each pair is at most √n.', 'i * i <= n avoids computing a square root.', 'Looping to n − 1 finds the same divisors one by one (the brute force).', 'Any divisor search.'),
    N(7, 'Checks whether i divides n.', 'Only divisors count.', 'n % i === 0 means i leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(8, 'Adds the small divisor i.', 'It is a proper divisor of n.', 'sum += i adds the divisor to the total.', 'Nothing simpler.', 'Summing matches.'),
    N(9, 'Checks that the partner n / i is a different number.', 'When n is a square, i and n / i are the same and must be added once.', 'Compare i with n / i.', 'Checking i * i !== n is the same test.', 'Divisor pairs in any factor search.'),
    N(10, 'Adds the large partner divisor n / i.', 'It divides n too and is smaller than n (because i ≥ 2).', 'sum += n / i adds the partner divisor.', 'Finding it with its own loop pass would be the slow way.', 'Getting two answers from one test.'),
    N(14, 'Answers whether the sum equals n.', 'That is the definition of a perfect number.', 'Number comparison.', 'Nothing else needed.', 'Checking a definition.'),
  ],
  complexity: { time: 'O(√n)', space: 'O(1)', reason: 'Only i up to √n is tried; each test can add two divisors.' },
  run({ n }, t) {
    t.emit('one?', 2, n === 1 ? 'n = 1: it has no proper divisors.' : `n = ${S(n)} is more than 1.`, listViz([n]), [['n', n]]);
    if (n === 1) {
      t.emit('return', 3, 'Return false: the sum of proper divisors of 1 is 0.', listViz([n]), [['answer', false]]);
      return false;
    }
    let sum = 1;
    const found = [1];
    t.emit('init', 5, 'sum = 1: 1 always divides n, and its partner n is not counted.', listViz(found, [0]), [['sum', 1]]);
    for (let i = 2; ; i++) {
      t.emit('loop', 6, i * i <= n ? `i = ${S(i)}: ${S(i)}² = ${S(i * i)} ≤ ${S(n)}, keep going.` : `i = ${S(i)}: ${S(i)}² = ${S(i * i)} > ${S(n)}, every pair has been found.`, listViz(found), [['i', i], ['sum', sum]]);
      if (i * i > n) break;
      const hit = n % i === 0;
      t.emit('test', 7, hit ? `${S(i)} divides ${S(n)}.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz(found), [['i', i]]);
      if (hit) {
        sum += i;
        found.push(i);
        t.emit('small', 8, `Add ${S(i)}: sum = ${S(sum)}.`, listViz(found, [found.length - 1]), [['sum', sum]]);
        const other = n / i;
        t.emit('pair?', 9, other !== i ? `Its partner ${S(n)} / ${S(i)} = ${S(other)} is different.` : `Its partner is ${S(i)} again (n is a square), so add it once.`, listViz(found), [['partner', other]]);
        if (other !== i) {
          sum += other;
          found.push(other);
          t.emit('large', 10, `Add the partner ${S(other)}: sum = ${S(sum)}.`, listViz(found, [found.length - 1]), [['sum', sum]]);
        }
      }
    }
    const ok = sum === n;
    t.emit('return', 14, ok ? `Sum ${S(sum)} = n: perfect.` : `Sum ${S(sum)} ≠ ${S(n)}: not perfect.`, listViz(found), [['answer', ok]]);
    return ok;
  },
  oracle: ({ n }) => [6, 28, 496, 8128].includes(n),
  format: (o) => S(o),
  teaching: {
    statement: 'A perfect number equals the sum of its proper divisors (all its divisors except itself). Given n, decide whether it is perfect. For example 28 = 1 + 2 + 4 + 7 + 14.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'true if n is perfect, otherwise false.',
    intuition: 'Divisors come in pairs i and n / i, and one of each pair is at most √n. So searching up to √n finds all of them.',
    bruteForce: 'Sum every i from 1 to n − 1 that divides n.',
    optimal: 'Loop i from 2 while i² ≤ n, adding i and n / i (once if equal), starting the sum at 1.',
    edgeCases: ['n = 1: not perfect (its proper-divisor sum is 0).', 'Perfect squares such as 36: the divisor 6 pairs with itself and must be added once.'],
    mistakes: ['Including n itself in the sum.', 'Adding √n twice for square numbers.'],
    hints: ['If 4 divides 28, what other divisor do you get for free?', 'How far do you need to search to find the smaller of every pair?'],
    interview: 'The √n pairing is the key idea for every divisor problem; say it out loud.',
  },
  examples: [
    { name: 'Perfect', raw: { n: '28' }, why: '1 + 2 + 4 + 7 + 14 = 28.' },
    { name: 'One', raw: { n: '1' }, why: 'The special case: not perfect.' },
    { name: 'Not perfect', raw: { n: '12' }, why: '1 + 2 + 3 + 4 + 6 = 16.' },
    { name: 'A square', raw: { n: '36' }, why: '6 pairs with itself and is added once.' },
  ],
  generate(rand) {
    if (rand() < 0.3) return { n: S([6, 28, 496][randInt(rand, 0, 2)] ?? 6) };
    return { n: S(randInt(rand, 1, 1000)) };
  },
};

// ───────────────────────────── Prime check ─────────────────────────────

const primeBrute: Approach<In, boolean> = {
  key: 'brute',
  name: 'Count all divisors',
  idea: 'A prime has exactly two divisors, 1 and itself. Test every i from 1 to n, count the divisors, and check the count is 2. It always tests all n candidates.',
  listing: `function solve({ n }) {
  let count = 0;
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) {
      count++;
    }
  }
  return count === 2;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    fnNote('decides whether n is prime'),
    N(2, 'Starts the divisor count at 0.', 'Nothing has been found before the loop starts.', 'A let that grows in the loop.', 'Stopping at the first extra divisor would be faster.', 'Counting matches.'),
    N(3, 'Tries every i from 1 to n.', 'Every divisor of n lies in that range.', 'A counting loop.', 'Trying only up to √n is enough (the optimal approach).', 'Exhaustive search.'),
    N(4, 'Checks whether i divides n.', 'Only divisors are counted.', 'n % i === 0 means i leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(5, 'Counts the divisor.', 'The total decides the answer.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
    N(8, 'Answers whether there were exactly two divisors.', 'Primes have exactly 1 and themselves; 1 has only one divisor and is not prime.', 'count === 2 compares the total with two.', 'Nothing else needed.', 'Definitions stated as counts.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'All n candidates are tested every time.' },
  run({ n }, t) {
    let count = 0;
    const found: number[] = [];
    t.emit('init', 2, 'count = 0: nothing counted yet.', listViz([0]), [['count', 0]]);
    t.emit('loop', 3, `Try every i from 1 to ${S(n)}.`, listViz([0]), [['n', n]]);
    for (let i = 1; i <= n; i++) {
      const hit = n % i === 0;
      t.emit('test', 4, hit ? `${S(i)} divides ${S(n)}.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz(found.length > 0 ? found : [0]), [['i', i], ['count', count]]);
      if (hit) {
        count++;
        found.push(i);
        t.emit('count', 5, `count is now ${S(count)}.`, listViz(found, [found.length - 1]), [['count', count]]);
      }
    }
    const ok = count === 2;
    t.emit('return', 8, ok ? 'Exactly two divisors: prime.' : `${S(count)} divisor(s): not prime.`, listViz(found), [['answer', ok]]);
    return ok;
  },
};

export const checkPrime: AlgorithmDef<In, boolean> = {
  id: 'check-prime',
  title: 'Is the number prime?',
  source: credit(779, 'Check for Prime Number', 52, 'check-for-prime-number'),
  family: 'math',
  catalogueIds: ['t0779'],
  ...oneNumber(1, 1000, CAP_NOTE),
  optimalName: 'Trial division up to √n',
  approaches: [primeBrute],
  listing: `function solve({ n }) {
  if (n < 2) {
    return false;
  }
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) {
      return false;
    }
  }
  return true;
}`,
  syntaxLines: [4, 8, 9, 11],
  notes: [
    fnNote('decides whether n is prime'),
    N(2, 'Checks for n below 2.', 'Primes start at 2; 1 has only one divisor.', 'A single comparison of two numbers.', 'Nothing else fits.', 'Excluding inputs outside a definition.'),
    N(3, 'Answers false for 1.', '1 is not prime by definition.', 'An early return ends the function here.', 'Nothing else fits.', 'Special cases at the top.'),
    N(5, 'Tries i from 2 while i × i ≤ n.', 'If n = a × b with both above √n, the product would exceed n; so any factor pair has one member ≤ √n.', 'i * i <= n avoids a square root.', 'Trying to n − 1 works but is far slower.', 'Primality and factor search.'),
    N(6, 'Checks whether i divides n.', 'Any divisor between 2 and √n proves n is not prime.', 'n % i === 0 means i leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(7, 'Answers false at the first divisor found.', 'One divisor is enough proof.', 'Early return stops the search.', 'Counting all divisors does needless work.', 'Searching for a counterexample.'),
    N(10, 'Answers true: n is prime.', 'No i up to √n divides n, so no factor pair exists.', 'A plain return of the value already computed.', 'Nothing else needed.', 'End of a counterexample search.'),
  ],
  complexity: { time: 'O(√n)', space: 'O(1)', reason: 'At most √n candidates are tried, stopping at the first divisor.' },
  run({ n }, t) {
    t.emit('small?', 2, n < 2 ? `n = ${S(n)} is below 2.` : `n = ${S(n)} is at least 2.`, listViz([n]), [['n', n]]);
    if (n < 2) {
      t.emit('return', 3, 'Return false: 1 is not prime.', listViz([n]), [['answer', false]]);
      return false;
    }
    for (let i = 2; ; i++) {
      t.emit('loop', 5, i * i <= n ? `i = ${S(i)}: ${S(i * i)} ≤ ${S(n)}, try it.` : `i = ${S(i)}: ${S(i * i)} > ${S(n)}, nothing left to try.`, listViz([n, i]), [['i', i]]);
      if (i * i > n) break;
      const hit = n % i === 0;
      t.emit('test', 6, hit ? `${S(i)} divides ${S(n)}.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz([n, i], [1]), [['i', i]]);
      if (hit) {
        t.emit('return', 7, `Return false: ${S(n)} = ${S(i)} × ${S(n / i)}.`, listViz([n, i], [1]), [['answer', false]]);
        return false;
      }
    }
    t.emit('return', 10, `Return true: no divisor up to √${S(n)}.`, listViz([n]), [['answer', true]]);
    return true;
  },
  oracle: ({ n }) => {
    if (n < 2) return false;
    const sieve = Array<boolean>(n + 1).fill(true);
    for (let p = 2; p <= n; p++) if (sieve[p]) for (let m = 2 * p; m <= n; m += p) sieve[m] = false;
    return sieve[n] === true;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (1 or more), decide whether it is prime: greater than 1 with no divisors other than 1 and itself.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'true if n is prime, otherwise false.',
    intuition: 'Factors come in pairs whose smaller member is at most √n. If nothing up to √n divides n, nothing does.',
    bruteForce: 'Count divisors from 1 to n; prime means exactly 2.',
    optimal: 'Try i from 2 while i² ≤ n; any divisor means not prime.',
    edgeCases: ['n = 1 is not prime.', 'n = 2 is prime: the loop does not run at all.', 'Squares of primes (49) are caught only when i reaches √n exactly.'],
    mistakes: ['Using i * i < n, which misses 49 = 7 × 7.', 'Calling 1 prime.'],
    hints: ['If n = a × b and a ≤ b, how big can a be?', 'Do you need to find every divisor, or just one?'],
    interview: 'Explain the √n bound clearly; mention the sieve for checking many numbers.',
  },
  examples: [
    { name: 'Prime', raw: { n: '97' }, why: 'Tries 2…9 and finds nothing.' },
    { name: 'One', raw: { n: '1' }, why: 'Not prime by definition.' },
    { name: 'Square of a prime', raw: { n: '49' }, why: 'Found only at i = 7 = √49.' },
    { name: 'Even', raw: { n: '10' }, why: 'Stops at the first divisor, 2.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 1000)) }),
};

// ───────────────────────────── Count primes up to n ─────────────────────────────

function numberGrid(n: number, state: (k: number) => 'plain' | 'on' | 'done' | 'muted' | 'off', current: number | null): Viz {
  const cols = 10;
  const rows = Math.ceil(n / cols);
  const cells = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r * cols + c + 1 <= n ? S(r * cols + c + 1) : '')));
  const tones = cells.map((row, r) => row.map((_, c) => (r * cols + c + 1 <= n ? state(r * cols + c + 1) : 'plain')));
  return gridViz(cells, {
    tones,
    current: current === null ? null : [Math.floor((current - 1) / cols), (current - 1) % cols],
    rowLabels: cells.map((_, r) => S(r * cols + 1)),
    colLabels: Array.from({ length: cols }, (_, c) => `+${S(c)}`),
    depsLabel: 'green: prime found, grey: not prime',
  });
}

function trialApproach(key: 'brute' | 'better'): Approach<In, number> {
  const sqrt = key === 'better';
  const cond = sqrt ? 'j * j <= i' : 'j < i';
  return {
    key,
    name: sqrt ? 'Test each number up to its square root' : 'Test each number against every smaller one',
    idea: sqrt
      ? 'Same as the brute force, but stop testing a number once j × j passes it: any factor pair has a member at most √i.'
      : 'For each i from 2 to n, try every j from 2 to i − 1; if none divides i, it is prime. Count those.',
    listing: `function solve({ n }) {
  let count = 0;
  for (let i = 2; i <= n; i++) {
    let prime = true;
    for (let j = 2; ${cond}; j++) {
      if (i % j === 0) {
        prime = false;
        break;
      }
    }
    if (prime) {
      count++;
    }
  }
  return count;
}`,
    syntaxLines: [9, 10, 13, 14, 16],
    notes: [
      fnNote('counts the primes from 2 to n'),
      N(2, 'Starts the prime count at 0.', 'Nothing has been found before the loop starts.', 'A let that grows in the loop.', 'Nothing to precompute.', 'Counting matches.'),
      N(3, 'Takes every candidate i from 2 to n.', 'Every number in the range has to be judged.', 'A counting loop; 1 is skipped because it is not prime.', 'A sieve judges them all together (the optimal approach).', 'Checking every item in a range.'),
      N(4, 'Assumes i is prime until a divisor shows otherwise.', 'The inner loop only needs to look for evidence against.', 'A boolean flag set to true.', 'A helper function returning early would avoid the flag.', 'Searching for a counterexample.'),
      N(5, sqrt ? 'Tries divisors j from 2 while j × j ≤ i.' : 'Tries every divisor j from 2 to i − 1.', sqrt ? 'A factor pair always has a member at most √i.' : 'Any divisor other than 1 and i lies in that range.', sqrt ? 'j * j <= i avoids a square root.' : 'j < i stops just before i itself.', sqrt ? 'Going to i − 1 finds the same answer more slowly.' : 'Stopping at √i is enough (the better approach).', 'Trial division for small numbers.'),
      N(6, 'Checks whether j divides i.', 'One divisor proves i is not prime.', 'i % j === 0 means j leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
      N(7, 'Marks i as not prime.', 'A divisor was found.', 'Sets the flag to false.', 'Nothing simpler.', 'Recording a counterexample.'),
      N(8, 'Stops testing i.', 'More divisors would not change the answer.', 'break leaves the inner loop only.', 'Without it the loop runs to the end for nothing.', 'Early exit from a search.'),
      N(11, 'Checks whether i survived every test.', 'Only primes are counted.', 'Reads the flag set by the inner loop.', 'Nothing simpler.', 'Acting on a search result.'),
      N(12, 'Counts i as a prime.', 'No divisor was found.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
      N(15, 'Returns how many primes there are from 2 to n.', 'Every candidate has been judged.', 'A plain return of the value already computed.', 'Nothing else to compute.', 'End of a counting loop.'),
    ],
    complexity: sqrt
      ? { time: 'O(n√n)', space: 'O(1)', reason: 'Each of the n numbers is tested by at most √n divisors.' }
      : { time: 'O(n²)', space: 'O(1)', reason: 'A prime i is tested by all i − 2 smaller numbers, so the total grows with n².' },
    run({ n }, t) {
      let count = 0;
      const verdict = new Map<number, boolean>();
      const look = (cur: number | null) => numberGrid(n, (k) => (verdict.get(k) === true ? 'done' : verdict.get(k) === false || k === 1 ? 'muted' : 'plain'), cur);
      t.emit('init', 2, 'count = 0: nothing counted yet.', look(null), [['count', 0]]);
      for (let i = 2; i <= n; i++) {
        t.emit('candidate', 3, `Candidate i = ${S(i)}.`, look(i), [['i', i], ['count', count]]);
        let prime = true;
        t.emit('assume', 4, `Assume ${S(i)} is prime until a divisor turns up.`, look(i), [['prime', true]]);
        t.emit('inner', 5, sqrt ? `Try j from 2 while j × j ≤ ${S(i)}.` : `Try j from 2 to ${S(i - 1)}.`, look(i), [['i', i]]);
        for (let j = 2; sqrt ? j * j <= i : j < i; j++) {
          const hit = i % j === 0;
          t.emit('test', 6, hit ? `${S(j)} divides ${S(i)}.` : `${S(i)} % ${S(j)} = ${S(i % j)}: not a divisor.`, look(i), [['i', i], ['j', j]]);
          if (hit) {
            prime = false;
            t.emit('not', 7, `${S(i)} is not prime.`, look(i), [['prime', false]]);
            t.emit('break', 8, `Stop testing ${S(i)}.`, look(i), [['i', i]]);
            break;
          }
        }
        verdict.set(i, prime);
        t.emit('check', 11, prime ? `No divisor found: ${S(i)} is prime.` : `${S(i)} had a divisor: skip it.`, look(i), [['prime', prime]]);
        if (prime) {
          count++;
          t.emit('count', 12, `count is now ${S(count)}.`, look(i), [['count', count]]);
        }
      }
      t.emit('return', 15, `Return the count, ${S(count)}.`, look(null), [['answer', count]]);
      return count;
    },
  };
}

export const countPrimes: AlgorithmDef<In, number> = {
  id: 'count-primes',
  title: 'Count the primes up to n',
  source: credit(790, 'Count of Prime Numbers till N', 53, 'count-of-prime-numbers-till-n'),
  family: 'math',
  catalogueIds: ['t0790'],
  ...oneNumber(2, 60, ' (The original allows up to 1,000; Odyssey stops at 60 so every number fits on the grid and the slower traces stay short.)'),
  optimalName: 'Sieve of Eratosthenes',
  approaches: [trialApproach('brute'), trialApproach('better')],
  listing: `function solve({ n }) {
  const composite = new Array(n + 1).fill(false);
  let count = 0;
  for (let i = 2; i <= n; i++) {
    if (composite[i]) {
      continue;
    }
    count++;
    for (let m = i * i; m <= n; m += i) {
      composite[m] = true;
    }
  }
  return count;
}`,
  syntaxLines: [7, 11, 12, 14],
  notes: [
    fnNote('counts the primes from 2 to n'),
    N(2, 'Makes a table of n + 1 flags, all "not crossed out".', 'The sieve crosses out multiples; whatever is left uncrossed is prime.', 'new Array(n + 1).fill(false); index k stands for the number k.', 'A Set of crossed-out numbers works but is slower than an array.', 'Marking many numbers at once: sieves, visited tables.'),
    N(3, 'Starts the prime count at 0.', 'Nothing has been found before the loop starts.', 'A let that grows in the loop.', 'Counting the false flags at the end also works.', 'Counting matches.'),
    N(4, 'Walks i from 2 to n in order.', 'By the time i is reached, every smaller prime has crossed out its multiples.', 'A counting loop.', 'Nothing simpler.', 'Processing numbers in increasing order.'),
    N(5, 'Checks whether i has been crossed out.', 'Crossed out means some smaller prime divides it.', 'Reads the flag for i.', 'Nothing simpler.', 'Table look-ups by index.'),
    N(6, 'Skips a crossed-out number.', 'It is not prime and its multiples are already crossed out by its prime factors.', 'continue moves to the next i.', 'An if/else around the rest works too.', 'Skipping work that is already done.'),
    N(8, 'Counts i as a prime.', 'No smaller prime divides it, so it is prime.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
    N(9, 'Visits the multiples of i, starting at i × i.', 'Smaller multiples k × i (k < i) were already crossed out by k\'s prime factors.', 'm starts at i * i and steps by i.', 'Starting at 2 × i is correct but repeats work.', 'Marking every k-th entry of a table.'),
    N(10, 'Crosses the multiple out.', 'A multiple of i (bigger than i) is not prime.', 'Sets its flag to true.', 'Nothing simpler.', 'Marking entries.'),
    N(13, 'Returns how many primes there are from 2 to n.', 'Every number has been judged.', 'A plain return of the value already computed.', 'Nothing else to compute.', 'The end of any sieve-style marking pass.'),
  ],
  complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'Each prime p crosses out about n / p numbers, and the sum of n / p over primes grows as n log log n; the table takes n + 1 flags.' },
  run({ n }, t) {
    const composite = new Array<boolean>(n + 1).fill(false);
    const primes = new Set<number>();
    const look = (cur: number | null) => numberGrid(n, (k) => (primes.has(k) ? 'done' : composite[k] === true || k === 1 ? 'muted' : 'plain'), cur);
    t.emit('table', 2, `A table of ${S(n + 1)} flags, nothing crossed out yet.`, look(null), [['n', n]]);
    let count = 0;
    t.emit('init', 3, 'count = 0: nothing counted yet.', look(null), [['count', 0]]);
    for (let i = 2; i <= n; i++) {
      t.emit('visit', 4, `Look at i = ${S(i)}.`, look(i), [['i', i], ['count', count]]);
      t.emit('test', 5, composite[i] === true ? `${S(i)} is crossed out.` : `${S(i)} is not crossed out: it is prime.`, look(i), [['i', i]]);
      if (composite[i] === true) {
        t.emit('skip', 6, `Skip ${S(i)}: already crossed out.`, look(i), [['i', i]]);
        continue;
      }
      count++;
      primes.add(i);
      t.emit('count', 8, `count is now ${S(count)}.`, look(i), [['count', count]]);
      t.emit('multiples', 9, i * i <= n ? `Cross out multiples of ${S(i)} from ${S(i * i)}.` : `${S(i)}² = ${S(i * i)} > ${S(n)}: no multiples left to cross out.`, look(i), [['i', i]]);
      for (let m = i * i; m <= n; m += i) {
        composite[m] = true;
        t.emit('cross', 10, `Cross out ${S(m)} (= ${S(i)} × ${S(m / i)}).`, look(m), [['m', m]]);
      }
    }
    t.emit('return', 13, `Return the count, ${S(count)}.`, look(null), [['answer', count]]);
    return count;
  },
  oracle: ({ n }) => [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97].filter((p) => p <= n).length,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (2 or more), count the prime numbers between 1 and n, including n itself if it is prime.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'How many primes are ≤ n.',
    intuition: 'Instead of testing each number, let each prime cross out its multiples. What is never crossed out is prime.',
    bruteForce: 'Test every i against every j < i.',
    optimal: 'Sieve of Eratosthenes: for each uncrossed i, count it and cross out i², i² + i, …',
    edgeCases: ['n = 2 → 1.', 'n itself prime (e.g. 97) must be counted.'],
    mistakes: ['Counting primes below n instead of up to n.', 'Starting the crossing at i instead of 2i or i², which crosses out the prime itself.'],
    hints: ['If 3 is prime, what do you know about 6, 9, 12 …?', 'Why may the crossing start at i × i?'],
    interview: 'Give the sieve\'s cost (n log log n) and memory (n); mention a segmented sieve for very large n.',
  },
  examples: [
    { name: 'n = 10', raw: { n: '10' }, why: '2, 3, 5, 7: four primes.' },
    { name: 'Smallest', raw: { n: '2' }, why: 'One prime; no crossing out at all.' },
    { name: 'n is prime', raw: { n: '13' }, why: '13 itself is counted.' },
    { name: 'Largest', raw: { n: '60' }, why: 'The whole grid: 17 primes.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 2, 60)) }),
};

// ───────────────────────────── GCD ─────────────────────────────

const gcdBrute: Approach<Two, number> = {
  key: 'brute',
  name: 'Count down from the smaller number',
  idea: 'The GCD is at most the smaller number. Try d from min(n1, n2) downwards; the first d dividing both is the greatest. 1 always divides both, so the loop always returns.',
  listing: `function solve({ n1, n2 }) {
  for (let d = Math.min(n1, n2); d >= 1; d--) {
    if (n1 % d === 0 && n2 % d === 0) {
      return d;
    }
  }
}`,
  syntaxLines: [5, 6, 7],
  notes: [
    N(1, 'Declares solve, which returns the greatest common divisor of n1 and n2.', 'The tests and the playground call it with both numbers.', 'Destructures the two inputs.', 'A plain function is enough.', 'Small number-theory helpers.'),
    N(2, 'Tries d from the smaller number down to 1.', 'A common divisor cannot exceed either number, and counting down means the first hit is the greatest.', 'Math.min picks the start; d-- steps down.', 'Euclid\'s algorithm skips almost all of these tries (the optimal approach).', 'Searching from the best possible answer downwards.'),
    N(3, 'Checks whether d divides both numbers.', 'That is what "common divisor" means.', 'Two remainder tests joined by &&.', 'Nothing simpler.', 'Divisibility tests.'),
    N(4, 'Returns the first common divisor found.', 'Counting down, the first one is the greatest; d = 1 always works, so this is always reached.', 'An early return ends the function here.', 'Nothing else needed.', 'Stopping at the first answer in a sorted search.'),
  ],
  complexity: { time: 'O(min(n1, n2))', space: 'O(1)', reason: 'Up to min(n1, n2) candidates are tried.' },
  run({ n1, n2 }, t) {
    const start = Math.min(n1, n2);
    for (let d = start; d >= 1; d--) {
      t.emit('try', 2, d === start ? `Start at the smaller number, d = ${S(d)}.` : `Next try d = ${S(d)}.`, listViz([n1, n2, d], [2]), [['d', d]]);
      const both = n1 % d === 0 && n2 % d === 0;
      t.emit('test', 3, both ? `${S(d)} divides both.` : `${S(n1)} % ${S(d)} = ${S(n1 % d)}, ${S(n2)} % ${S(d)} = ${S(n2 % d)}: not both zero.`, listViz([n1, n2, d], [2]), [['d', d]]);
      if (both) {
        t.emit('return', 4, `Return ${S(d)}: the greatest common divisor.`, listViz([n1, n2, d], [2]), [['answer', d]]);
        return d;
      }
    }
    return 1;
  },
};

const gcdBetter: Approach<Two, number> = {
  key: 'better',
  name: 'Euclid by subtraction',
  idea: 'Any common divisor of a and b also divides a − b. So replace the larger number by the difference until both are equal; that value is the GCD. Faster than trying every number, but slow when one number is much bigger.',
  listing: `function solve({ n1, n2 }) {
  let a = n1;
  let b = n2;
  while (a !== b) {
    if (a > b) {
      a -= b;
    } else {
      b -= a;
    }
  }
  return a;
}`,
  syntaxLines: [7, 9, 10, 12],
  notes: [
    N(1, 'Declares solve, which returns the greatest common divisor of n1 and n2.', 'The tests and the playground call it with both numbers.', 'Destructures the two inputs.', 'A plain function is enough.', 'Small number-theory helpers.'),
    N(2, 'Copies n1 into a working variable a.', 'The loop changes the numbers; working copies keep the inputs readable.', 'A let, since the loop changes it.', 'Changing n1 directly works too.', 'Keeping working copies of inputs.'),
    N(3, 'Copies n2 into b.', 'Same reason as a.', 'A let, since the loop changes it.', 'Same choice as above.', 'Keeping working copies of inputs.'),
    N(4, 'Repeats until the two numbers are equal.', 'When a = b, that value divides both and is the GCD.', 'A while loop on a !== b.', 'Using % instead of repeated subtraction jumps many steps at once (the optimal approach).', 'Shrinking a problem until it is trivial.'),
    N(5, 'Checks which number is larger.', 'The larger one is replaced by the difference, which stays positive.', 'A single comparison of two numbers.', 'Math.max/Math.min with a swap works too.', 'Keeping values positive.'),
    N(6, 'Replaces a by a − b.', 'gcd(a, b) = gcd(a − b, b): the common divisors are the same.', 'a -= b subtracts in place.', 'a % b does many subtractions at once.', 'Euclid\'s idea, in its original form.'),
    N(8, 'Replaces b by b − a.', 'Same rule with the roles swapped.', 'b -= a subtracts in place.', 'Same trade-off as the line above.', 'Euclid\'s idea, in its original form.'),
    N(11, 'Returns the common value.', 'a = b now, and it is the GCD.', 'A plain return of the value already computed.', 'Returning b is the same.', 'End of a shrinking loop.'),
  ],
  complexity: { time: 'O(max(n1, n2))', space: 'O(1)', reason: 'Each step lowers the larger number by at least 1; with gcd(1000, 1) that is 999 steps.' },
  run({ n1, n2 }, t) {
    let a = n1;
    t.emit('a', 2, `a is now ${S(a)}.`, listViz([a, n2]), [['a', a]]);
    let b = n2;
    t.emit('b', 3, `b is now ${S(b)}.`, listViz([a, b]), [['a', a], ['b', b]]);
    for (;;) {
      t.emit('check', 4, a !== b ? `${S(a)} ≠ ${S(b)}: keep subtracting.` : `Both are ${S(a)}: done.`, listViz([a, b]), [['a', a], ['b', b]]);
      if (a === b) break;
      t.emit('which', 5, a > b ? `a = ${S(a)} is larger.` : `b = ${S(b)} is larger.`, listViz([a, b], [a > b ? 0 : 1]), [['a', a], ['b', b]]);
      if (a > b) {
        a -= b;
        t.emit('sub-a', 6, `a = ${S(a + b)} − ${S(b)} = ${S(a)}.`, listViz([a, b], [0]), [['a', a]]);
      } else {
        b -= a;
        t.emit('sub-b', 8, `b = ${S(b + a)} − ${S(a)} = ${S(b)}.`, listViz([a, b], [1]), [['b', b]]);
      }
    }
    t.emit('return', 11, `Return the GCD, ${S(a)}.`, listViz([a, b]), [['answer', a]]);
    return a;
  },
};

export const gcd: AlgorithmDef<Two, number> = {
  id: 'gcd',
  title: 'Greatest common divisor of two numbers',
  source: credit(693, 'GCD of Two Numbers', 54, 'gcd-of-two-numbers'),
  family: 'math',
  catalogueIds: ['t0693'],
  ...twoNumbers,
  optimalName: 'Euclid\'s algorithm with remainders',
  approaches: [gcdBrute, gcdBetter],
  listing: `function solve({ n1, n2 }) {
  let a = n1;
  let b = n2;
  while (b !== 0) {
    const r = a % b;
    a = b;
    b = r;
  }
  return a;
}`,
  syntaxLines: [8, 10],
  notes: [
    N(1, 'Declares solve, which returns the greatest common divisor of n1 and n2.', 'The tests and the playground call it with both numbers.', 'Destructures the two inputs.', 'A recursive one-liner gcd(b, a % b) is the same algorithm.', 'Small number-theory helpers.'),
    N(2, 'Copies n1 into a.', 'The loop rewrites both numbers.', 'A let, since the loop changes it.', 'Changing n1 directly works too.', 'Keeping working copies of inputs.'),
    N(3, 'Copies n2 into b.', 'Same reason as for a: the loop rewrites it.', 'A let, since the loop changes it.', 'Same choice as for a: copying keeps inputs intact.', 'Keeping working copies of inputs.'),
    N(4, 'Repeats until b becomes 0.', 'gcd(a, 0) = a, so a zero remainder ends the search.', 'A while loop on b !== 0.', 'Looping on a !== b is the subtraction version.', 'Euclid\'s algorithm.'),
    N(5, 'Takes the remainder of a divided by b.', 'gcd(a, b) = gcd(b, a mod b): the remainder keeps every common divisor.', 'a % b gives the remainder of the division.', 'Repeated subtraction reaches the same remainder one step at a time.', 'Reducing a pair of numbers fast.'),
    N(6, 'Moves the old b into a.', 'The pair becomes (b, r).', 'A plain assignment of the value.', 'Destructuring [a, b] = [b, a % b] does both moves at once.', 'Rotating values.'),
    N(7, 'Moves the remainder into b.', 'Completes the step to (b, r).', 'A plain assignment of the value.', 'Same trade-off as the line above.', 'Rotating values.'),
    N(9, 'Returns a, the GCD.', 'b is 0, and gcd(a, 0) = a.', 'A plain return of the value already computed.', 'Nothing else needed.', 'End of Euclid\'s algorithm.'),
  ],
  complexity: { time: 'O(log min(n1, n2))', space: 'O(1)', reason: 'Every two steps at least halve the smaller number, so the number of steps grows with its logarithm.' },
  run({ n1, n2 }, t) {
    let a = n1;
    t.emit('a', 2, `a is now ${S(a)}.`, listViz([a, n2]), [['a', a]]);
    let b = n2;
    t.emit('b', 3, `b is now ${S(b)}.`, listViz([a, b]), [['a', a], ['b', b]]);
    for (;;) {
      t.emit('check', 4, b !== 0 ? `b = ${S(b)} is not 0: divide again.` : 'b is 0: a is the answer.', listViz([a, b]), [['a', a], ['b', b]]);
      if (b === 0) break;
      const r = a % b;
      t.emit('rem', 5, `Remainder: ${S(a)} % ${S(b)} = ${S(r)}.`, listViz([a, b, r], [2]), [['r', r]]);
      a = b;
      t.emit('shift-a', 6, `a is now ${S(a)}.`, listViz([a, b, r], [0]), [['a', a]]);
      b = r;
      t.emit('shift-b', 7, `b is now ${S(b)}.`, listViz([a, b], [1]), [['b', b]]);
    }
    t.emit('return', 9, `Return the GCD, ${S(a)}.`, listViz([a, b], [0]), [['answer', a]]);
    return a;
  },
  oracle: ({ n1, n2 }) => {
    const divs = (x: number) => new Set(Array.from({ length: x }, (_, i) => i + 1).filter((d) => x % d === 0));
    const da = divs(n1);
    return Math.max(...[...divs(n2)].filter((d) => da.has(d)));
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given two whole numbers n1 and n2 (each from 1 to 1,000), find their greatest common divisor: the largest number that divides both.',
    inputFormat: 'Two whole numbers n1 and n2.',
    outputFormat: 'The greatest common divisor of n1 and n2.',
    intuition: 'A number divides both a and b exactly when it divides b and a mod b. So the pair can shrink fast without losing the answer.',
    bruteForce: 'Try d from min(n1, n2) down to 1; return the first common divisor.',
    optimal: 'Euclid: replace (a, b) by (b, a mod b) until b is 0; then a is the GCD.',
    edgeCases: ['Equal numbers: the GCD is the number itself.', 'One number divides the other (12, 4): the answer is the smaller one.', 'Co-prime numbers (8, 15): the answer is 1.'],
    mistakes: ['Counting up from 1 and returning the first common divisor (that is always 1).', 'Stopping the loop when a is 0 instead of b, and returning the wrong variable.'],
    hints: ['If d divides both 48 and 18, does it divide 48 − 18?', 'What is the GCD of a number and 0?'],
    interview: 'Euclid\'s algorithm and its O(log) bound are expected knowledge; LCM follows as a × b / GCD.',
  },
  examples: [
    { name: 'Typical', raw: { n1: '48', n2: '18' }, why: 'Answer 6, reached in three remainders.' },
    { name: 'Co-prime', raw: { n1: '8', n2: '15' }, why: 'Answer 1.' },
    { name: 'Equal', raw: { n1: '7', n2: '7' }, why: 'Answer 7 at once.' },
    { name: 'Very unequal', raw: { n1: '1000', n2: '3' }, why: 'Subtraction takes hundreds of steps; remainders take two.' },
  ],
  generate(rand) {
    const g = randInt(rand, 1, 20);
    if (rand() < 0.5) return { n1: S(g * randInt(rand, 1, 50)), n2: S(g * randInt(rand, 1, 50)) };
    return { n1: S(randInt(rand, 1, 1000)), n2: S(randInt(rand, 1, 1000)) };
  },
};

// ───────────────────────────── LCM ─────────────────────────────

const lcmBrute: Approach<Two, number> = {
  key: 'brute',
  name: 'Walk the multiples of the larger number',
  idea: 'The LCM is a multiple of the larger number. Try big, 2·big, 3·big … until one is also divisible by the smaller number.',
  listing: `function solve({ n1, n2 }) {
  const big = Math.max(n1, n2);
  const small = Math.min(n1, n2);
  let m = big;
  while (m % small !== 0) {
    m += big;
  }
  return m;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which returns the least common multiple of n1 and n2.', 'The tests and the playground call it with both numbers.', 'Destructures the two inputs.', 'A plain function is enough.', 'Small number-theory helpers.'),
    N(2, 'Picks the larger number.', 'Stepping by the larger number visits fewer candidates.', 'Math.max returns the larger input.', 'Stepping by the smaller one also works, more slowly.', 'Choosing the bigger stride.'),
    N(3, 'Picks the smaller number.', 'Each candidate is tested against it.', 'Math.min returns the smaller input.', 'Nothing simpler.', 'Ordering a pair.'),
    N(4, 'Starts at the larger number itself.', 'It is the first multiple of big, and the LCM is at least that.', 'A let, since the loop changes it.', 'Starting at 1 and testing both divisibilities is slower.', 'Starting a search at its lower bound.'),
    N(5, 'Keeps going while m is not divisible by the smaller number.', 'm is always a multiple of big; once small divides it too, it is common.', 'm % small !== 0.', 'Nothing simpler.', 'Searching multiples.'),
    N(6, 'Moves to the next multiple of big.', 'Only multiples of big can be the answer.', 'm += big jumps to the next multiple.', 'Nothing simpler.', 'Stepping by a stride.'),
    N(8, 'Returns the first common multiple found.', 'Going up from the smallest, the first hit is the least.', 'A plain return of the value already computed.', 'Nothing else needed.', 'End of an upward search.'),
  ],
  complexity: { time: 'O(min(n1, n2))', space: 'O(1)', reason: 'At most small multiples of big are tried, because small × big is always common.' },
  run({ n1, n2 }, t) {
    const big = Math.max(n1, n2);
    t.emit('big', 2, `The larger number is ${S(big)}.`, listViz([n1, n2]), [['big', big]]);
    const small = Math.min(n1, n2);
    t.emit('small', 3, `The smaller number is ${S(small)}.`, listViz([big, small]), [['small', small]]);
    let m = big;
    t.emit('start', 4, `Start the search at m = ${S(m)}.`, listViz([big, small, m], [2]), [['m', m]]);
    for (;;) {
      t.emit('test', 5, m % small !== 0 ? `${S(m)} % ${S(small)} = ${S(m % small)}: not common yet.` : `${S(small)} divides ${S(m)}: common multiple found.`, listViz([big, small, m], [2]), [['m', m]]);
      if (m % small === 0) break;
      m += big;
      t.emit('next', 6, `Next multiple of ${S(big)}: m = ${S(m)}.`, listViz([big, small, m], [2]), [['m', m]]);
    }
    t.emit('return', 8, `Return the LCM, ${S(m)}.`, listViz([big, small, m], [2]), [['answer', m]]);
    return m;
  },
};

export const lcm: AlgorithmDef<Two, number> = {
  id: 'lcm',
  title: 'Least common multiple of two numbers',
  source: credit(792, 'LCM of two numbers', 55, 'lcm-of-two-numbers'),
  family: 'math',
  catalogueIds: ['t0792'],
  ...twoNumbers,
  optimalName: 'Divide the product by the GCD',
  approaches: [lcmBrute],
  listing: `function solve({ n1, n2 }) {
  let a = n1;
  let b = n2;
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return (n1 / a) * n2;
}`,
  syntaxLines: [6, 8],
  notes: [
    N(1, 'Declares solve, which returns the least common multiple of n1 and n2.', 'The tests and the playground call it with both numbers.', 'Destructures the two inputs.', 'A plain function is enough.', 'Small number-theory helpers.'),
    N(2, 'Copies n1 into a for Euclid\'s algorithm.', 'The GCD is computed on copies; the originals are needed at the end.', 'A let, since the loop changes it.', 'A separate gcd helper does the same.', 'Keeping working copies of inputs.'),
    N(3, 'Copies n2 into b.', 'Same reason as for a: the loop rewrites it.', 'A let, since the loop changes it.', 'Same choice as for a: copying keeps inputs intact.', 'Keeping working copies of inputs.'),
    N(4, 'Runs Euclid\'s algorithm until b is 0.', 'Then a holds gcd(n1, n2).', 'A while loop on b !== 0.', 'Subtraction or counting down also find the GCD, more slowly.', 'Euclid\'s algorithm.'),
    N(5, 'Replaces (a, b) by (b, a mod b).', 'The remainder keeps every common divisor.', 'Destructuring assigns both at once, so no temporary is needed.', 'A temporary variable does the same in three lines.', 'Swapping or rotating values.'),
    N(7, 'Returns n1 × n2 divided by the GCD.', 'n1 × n2 = gcd × lcm for any two positive numbers.', 'Dividing n1 first keeps the intermediate value small.', 'Walking multiples finds the same number slowly.', 'LCM from GCD; fractions with a common denominator.'),
  ],
  complexity: { time: 'O(log min(n1, n2))', space: 'O(1)', reason: 'The cost is Euclid\'s algorithm; the final division is one step.' },
  run({ n1, n2 }, t) {
    let a = n1;
    t.emit('a', 2, `a is now ${S(a)}.`, listViz([a, n2]), [['a', a]]);
    let b = n2;
    t.emit('b', 3, `b is now ${S(b)}.`, listViz([a, b]), [['a', a], ['b', b]]);
    for (;;) {
      t.emit('check', 4, b !== 0 ? `b = ${S(b)}: another remainder step.` : `b is 0: gcd = ${S(a)}.`, listViz([a, b]), [['a', a], ['b', b]]);
      if (b === 0) break;
      const r = a % b;
      t.emit('step', 5, `(a, b) = (${S(b)}, ${S(a)} % ${S(b)} = ${S(r)}).`, listViz([b, r]), [['a', b], ['b', r]]);
      a = b;
      b = r;
    }
    const out = (n1 / a) * n2;
    t.emit('return', 7, `${S(n1)} / ${S(a)} × ${S(n2)} = ${S(out)}.`, listViz([n1, n2, out], [2]), [['answer', out]]);
    return out;
  },
  oracle: ({ n1, n2 }) => {
    let m = n1;
    while (m % n2 !== 0) m += n1;
    return m;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given two whole numbers n1 and n2 (each from 1 to 1,000), find their least common multiple: the smallest positive number that both divide.',
    inputFormat: 'Two whole numbers n1 and n2.',
    outputFormat: 'The least common multiple of n1 and n2.',
    intuition: 'For positive numbers, gcd × lcm = n1 × n2. Euclid gives the GCD fast, and the LCM follows by division.',
    bruteForce: 'Walk the multiples of the larger number until the smaller one divides it.',
    optimal: 'lcm = n1 / gcd(n1, n2) × n2.',
    edgeCases: ['One divides the other (4, 12): the LCM is the larger number.', 'Co-prime numbers (8, 15): the LCM is the product.', 'Both 1: the LCM is 1.'],
    mistakes: ['Returning n1 × n2 without dividing by the GCD.', 'Computing n1 × n2 first in a fixed-size integer type, which can overflow; divide first.'],
    hints: ['How are gcd(4, 6) = 2 and lcm(4, 6) = 12 related to 4 × 6?', 'You already know a fast way to get the GCD.'],
    interview: 'Mention dividing before multiplying to avoid overflow.',
  },
  examples: [
    { name: 'Typical', raw: { n1: '4', n2: '6' }, why: 'gcd 2, so lcm 12.' },
    { name: 'Co-prime', raw: { n1: '8', n2: '15' }, why: 'lcm is the product, 120.' },
    { name: 'Ones', raw: { n1: '1', n2: '1' }, why: 'The smallest case.' },
    { name: 'One divides the other', raw: { n1: '12', n2: '4' }, why: 'The larger number is the answer.' },
  ],
  generate: (rand) => ({ n1: S(randInt(rand, 1, 1000)), n2: S(randInt(rand, 1, 1000)) }),
};

// ───────────────────────────── Divisors ─────────────────────────────

const divBrute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Try every number from 1 to n',
  idea: 'Test each i from 1 to n and keep the ones that divide n. They come out already in increasing order.',
  listing: `function solve({ n }) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) {
      out.push(i);
    }
  }
  return out;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    fnNote('lists every divisor of n in increasing order'),
    N(2, 'Starts an empty list of divisors.', 'Divisors are added as they are found.', 'An array literal.', 'Nothing simpler.', 'Collecting results.'),
    N(3, 'Tries every i from 1 to n.', 'Every divisor of n lies in that range.', 'A counting loop.', 'Going only to √n and pairing is much faster (the optimal approach).', 'Exhaustive search.'),
    N(4, 'Checks whether i divides n.', 'Only divisors are kept.', 'n % i === 0 means i leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(5, 'Adds i to the list.', 'It divides n, and i only grows, so the list stays sorted.', 'out.push(i) appends it at the end.', 'Nothing simpler.', 'Collecting results in order.'),
    N(8, 'Returns the divisors.', 'Every candidate has been tested.', 'A plain return of the value already computed.', 'Nothing else needed.', 'End of a collecting loop.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n remainder tests; apart from the answer itself, nothing grows with n.' },
  run({ n }, t) {
    const out: number[] = [];
    t.emit('init', 2, 'No divisors found yet.', listViz([0]), [['out', []]]);
    t.emit('loop', 3, `Try every i from 1 to ${S(n)}.`, listViz([0]), [['n', n]]);
    for (let i = 1; i <= n; i++) {
      const hit = n % i === 0;
      t.emit('test', 4, hit ? `${S(i)} divides ${S(n)}.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz(out.length > 0 ? out : [0]), [['i', i]]);
      if (hit) {
        out.push(i);
        t.emit('push', 5, `Keep ${S(i)} as a divisor.`, listViz(out, [out.length - 1]), [['out', [...out]]]);
      }
    }
    t.emit('return', 8, `Return ${S(out.length)} divisors.`, listViz(out), [['answer', [...out]]]);
    return out;
  },
};

export const divisors: AlgorithmDef<In, number[]> = {
  id: 'divisors',
  title: 'All divisors of a number',
  source: credit(690, 'Divisors of a Number', 56, 'divisors-of-a-number'),
  family: 'math',
  catalogueIds: ['t0690'],
  ...oneNumber(1, 1000, ''),
  optimalName: 'Divisor pairs up to √n',
  approaches: [divBrute],
  listing: `function solve({ n }) {
  const small = [];
  const large = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      small.push(i);
      if (i !== n / i) {
        large.push(n / i);
      }
    }
  }
  return small.concat(large.reverse());
}`,
  syntaxLines: [9, 10, 11, 13],
  notes: [
    fnNote('lists every divisor of n in increasing order'),
    N(2, 'Starts a list for the small divisors (up to √n).', 'They are found in increasing order.', 'An array literal.', 'One list plus a sort at the end costs an extra sort.', 'Collecting results in two halves.'),
    N(3, 'Starts a list for their large partners (above √n).', 'Each small divisor i comes with a partner n / i, found in decreasing order.', 'An array literal.', 'Same choice as above.', 'Collecting results in two halves.'),
    N(4, 'Tries i from 1 while i × i ≤ n.', 'Divisors pair up as (i, n / i) with i ≤ √n.', 'i * i <= n avoids a square root.', 'Trying every i up to n is the brute force.', 'Any divisor search.'),
    N(5, 'Checks whether i divides n.', 'Only divisors are kept.', 'n % i === 0 means i leaves no remainder.', 'Nothing simpler.', 'Divisibility tests.'),
    N(6, 'Keeps i as a small divisor.', 'It divides n, so it belongs in the answer.', 'small.push(i) appends it at the end.', 'Nothing simpler.', 'Collecting results.'),
    N(7, 'Checks that the partner n / i is a different number.', 'For a square n, i = n / i must be listed once.', 'Compare i with n / i.', 'i * i !== n is the same test.', 'Divisor pairs in any factor search.'),
    N(8, 'Keeps the partner n / i as a large divisor.', 'It divides n too.', 'large.push(n / i).', 'Nothing simpler.', 'Getting two results from one test.'),
    N(12, 'Joins the small divisors with the large ones reversed.', 'Large partners were found largest first; reversed, they continue the increasing order.', 'concat after reverse.', 'Sorting the merged list works but costs more.', 'Merging two runs that are already ordered.'),
  ],
  complexity: { time: 'O(√n)', space: 'O(1)', reason: 'Only i up to √n is tried; apart from the answer itself nothing grows with n.' },
  run({ n }, t) {
    const small: number[] = [];
    t.emit('small', 2, 'small = [].', listViz([0]), [['small', []]]);
    const large: number[] = [];
    t.emit('large', 3, 'large = [].', listViz([0]), [['large', []]]);
    const both = () => (small.length + large.length > 0 ? [...small, ...large] : [0]);
    for (let i = 1; ; i++) {
      t.emit('loop', 4, i * i <= n ? `i = ${S(i)}: ${S(i * i)} ≤ ${S(n)}, try it.` : `i = ${S(i)}: ${S(i * i)} > ${S(n)}, every pair found.`, listViz(both()), [['i', i]]);
      if (i * i > n) break;
      const hit = n % i === 0;
      t.emit('test', 5, hit ? `${S(i)} divides ${S(n)}.` : `${S(n)} % ${S(i)} = ${S(n % i)}: no.`, listViz(both()), [['i', i]]);
      if (hit) {
        small.push(i);
        t.emit('push-small', 6, `small gets ${S(i)}.`, listViz(both(), [small.length - 1]), [['small', [...small]]]);
        const other = n / i;
        t.emit('pair?', 7, other !== i ? `Its partner ${S(other)} is different.` : `Its partner is ${S(i)} again: list it once.`, listViz(both()), [['partner', other]]);
        if (other !== i) {
          large.push(other);
          t.emit('push-large', 8, `large gets ${S(other)}.`, listViz(both(), [small.length + large.length - 1]), [['large', [...large]]]);
        }
      }
    }
    const out = small.concat([...large].reverse());
    t.emit('return', 12, `small then large reversed: ${JSON.stringify(out)}.`, listViz(out), [['answer', out]]);
    return out;
  },
  oracle: ({ n }) => {
    const out: number[] = [];
    for (let d = n; d >= 1; d--) if (n % d === 0) out.unshift(d);
    return out;
  },
  format: (o) => o.join(' '),
  teaching: {
    statement: 'Given a whole number n from 1 to 1,000, list all of its divisors in increasing order.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The divisors of n, smallest first, separated by spaces.',
    intuition: 'Divisors pair up as (i, n / i), so finding the ones up to √n finds them all. The small ones come out increasing and their partners decreasing.',
    bruteForce: 'Test every i from 1 to n.',
    optimal: 'Test i while i² ≤ n; keep i and n / i (once if equal); output small ones, then large ones reversed.',
    edgeCases: ['n = 1 → just 1.', 'Perfect squares (36): 6 appears once.', 'Primes have exactly two divisors.'],
    mistakes: ['Listing √n twice for square numbers.', 'Returning the divisors unsorted (small, large, small, large …).'],
    hints: ['If 3 divides 36, which other divisor comes with it?', 'In what order are the partners found?'],
    interview: 'Point out that the output order matters and that merging two ordered halves avoids a sort.',
  },
  examples: [
    { name: 'n = 36', raw: { n: '36' }, why: 'A square: 6 pairs with itself.' },
    { name: 'One', raw: { n: '1' }, why: 'Only one divisor.' },
    { name: 'Prime', raw: { n: '13' }, why: 'Only 1 and 13.' },
    { name: 'Many divisors', raw: { n: '60' }, why: 'Twelve divisors in six pairs.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 1000)) }),
};
