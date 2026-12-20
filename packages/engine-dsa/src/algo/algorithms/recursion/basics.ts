import { intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { reverseString, palindromeCheck } from '../basics/strings.js';
import { sumArray } from '../basics/arrays.js';
import { checkSorted } from '../check-sorted.js';
import { checkPrime, factorial } from '../maths/divisors.js';
import { N, credit, digitViz, fnNote, listViz } from '../maths/kit.js';
import { textViz } from '../basics/kit.js';
import { reverseArray } from '../reverse-array.js';

/**
 * The A2Z sheet's recursion warm-ups (positions 74–83). Seven of them are problems the sheet
 * already asked earlier, listed again so they can be solved recursively; those reuse the earlier
 * problem (whose brute approach is the recursive one where that fits) under their own catalogue
 * entry, with the original's limits. Three are new: sum of 1..N, digital root, Fibonacci.
 */

const S = String;

interface In {
  readonly n: number;
}
interface Nums {
  readonly nums: number[];
}

const again = (where: string) => `The sheet asks this again in its recursion step; it is the same task as ${where}.`;

function oneNumber(lo: number, hi: number, note = '') {
  return {
    fields: [{ name: 'n', label: 'n', hint: `A whole number from ${S(lo)} to ${hi.toLocaleString('en-US')}.` }],
    limits: `${S(lo)} ≤ n ≤ ${hi.toLocaleString('en-US')}.${note}`,
    parse(raw: Readonly<Record<string, string>>) {
      const n = intValue(raw['n'], 'n', lo, hi);
      return n.ok ? { ok: true as const, input: { n: n.input } } : n;
    },
  };
}

const smallNums = (lo: number) => ({
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from ${S(lo)} to 100, commas between. Up to 16.` }],
  limits: `1–16 numbers, each from ${S(lo)} to 100.`,
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo, hi: 100 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
});

// ───────────────────────────── Sum of 1..N ─────────────────────────────

const sumRec: Approach<In, number> = {
  key: 'brute',
  name: 'Recursion: n plus the sum up to n − 1',
  idea: 'The sum of 1..n is n plus the sum of 1..n − 1, and the sum up to 0 is 0. A function calling itself follows that rule directly, but n calls wait on the call stack.',
  listing: `function solve({ n }) {
  if (n === 0) {
    return 0;
  }
  return n + solve({ n: n - 1 });
}`,
  syntaxLines: [4, 6],
  notes: [
    fnNote('returns 1 + 2 + … + n'),
    N(2, 'Checks for the base case n = 0.', 'The recursion has to stop, and the sum of no numbers is 0.', 'A strict equality test against 0.', 'Stopping at n = 1 works too, since the input is at least 1.', 'Every recursive function needs a base case.'),
    N(3, 'Returns 0 for the empty sum.', 'Adding nothing gives 0.', 'An early return ends this call.', 'Nothing else fits.', 'Base cases of sums.'),
    N(5, 'Adds n to the sum of 1..n − 1, which a recursive call works out.', 'sum(n) = n + sum(n − 1) is the whole definition.', 'The call finishes first; then the addition happens on the way back.', 'A loop or the formula avoids the waiting calls.', 'Recursive definitions over a count.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'n calls, each one addition, and all of them wait on the call stack at once.' },
  run({ n }, t) {
    const go = (k: number): number => {
      t.emit('base?', 2, k === 0 ? 'n = 0: the base case.' : `Call with n = ${S(k)}: not the base case.`, listViz([k]), [['n', k]]);
      if (k === 0) {
        t.emit('zero', 3, 'Return 0 for the empty sum.', listViz([0]), [['returns', 0]]);
        return 0;
      }
      const rest = go(k - 1);
      t.emit('add', 5, `Back in the call with n = ${S(k)}: ${S(k)} + ${S(rest)} = ${S(k + rest)}.`, listViz([k, rest]), [['returns', k + rest]]);
      return k + rest;
    };
    return go(n);
  },
};

const sumLoop: Approach<In, number> = {
  key: 'better',
  name: 'Add 1 to n in a loop',
  idea: 'Keep one running total and add every number from 1 to n to it. Same n additions as the recursion, but no waiting calls.',
  listing: `function solve({ n }) {
  let sum = 0;
  for (let k = 1; k <= n; k++) {
    sum += k;
  }
  return sum;
}`,
  syntaxLines: [5, 7],
  notes: [
    fnNote('returns 1 + 2 + … + n'),
    N(2, 'Starts the running total at 0.', 'Nothing has been added yet.', 'A let, because it grows in the loop.', 'Nothing to precompute.', 'Running totals over a range.'),
    N(3, 'Runs k from 1 to n.', 'Each of those numbers is part of the sum.', 'A counting loop with <= n.', 'The closed formula skips the loop entirely (the optimal approach).', 'Sums over a range.'),
    N(4, 'Adds k to the total.', 'After the pass for k, sum is 1 + … + k.', 'sum += k adds in place.', 'Nothing simpler.', 'Running totals over a range.'),
    N(6, 'Returns the total.', 'Every number from 1 to n has been added.', 'A plain return of the finished total.', 'Nothing else to compute.', 'The end of an accumulation.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n additions and one running total.' },
  run({ n }, t) {
    let sum = 0;
    t.emit('init', 2, 'sum = 0: nothing added yet.', listViz([0]), [['sum', 0]]);
    for (let k = 1; ; k++) {
      t.emit('loop', 3, k <= n ? `k = ${S(k)} ≤ ${S(n)}: add it.` : `k = ${S(k)} is past n: done.`, listViz([k, sum]), [['k', k], ['sum', sum]]);
      if (k > n) break;
      sum += k;
      t.emit('add', 4, `sum is now ${S(sum)}.`, listViz([k, sum], [1]), [['sum', sum]]);
    }
    t.emit('return', 6, `Return the total, ${S(sum)}.`, listViz([sum]), [['answer', sum]]);
    return sum;
  },
};

export const sumFirstN: AlgorithmDef<In, number> = {
  id: 'sum-first-n',
  title: 'Sum of the first N numbers',
  source: credit(932, 'Sum of First N Numbers', 74, 'sum-of-first-n-numbers'),
  family: 'recursion',
  catalogueIds: ['t0932', 't1397', 't1415'],
  ...oneNumber(1, 1000),
  optimalName: 'Gauss\'s formula n(n + 1) / 2',
  approaches: [sumRec, sumLoop],
  listing: `function solve({ n }) {
  return n * (n + 1) / 2;
}`,
  syntaxLines: [3],
  notes: [
    fnNote('returns 1 + 2 + … + n'),
    N(2, 'Computes the sum with the formula n(n + 1) / 2.', 'Pairing 1 with n, 2 with n − 1, and so on gives pairs that each add to n + 1; there are n / 2 such pairs.', 'One multiplication and one division; n(n + 1) is always even, so the result is whole.', 'The loop or the recursion give the same number with n steps.', 'Sums of arithmetic sequences; counting pairs.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One multiplication and one division whatever n is.' },
  run({ n }, t) {
    const out = (n * (n + 1)) / 2;
    t.emit('formula', 2, `${S(n)} × ${S(n + 1)} / 2 = ${S(out)}.`, listViz([n, n + 1, out], [2]), [['answer', out]]);
    return out;
  },
  oracle: ({ n }) => Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a + b, 0),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number N from 1 to 1,000, return 1 + 2 + … + N. The sheet suggests solving it with recursion first.',
    inputFormat: 'One whole number N, typed in the box.',
    outputFormat: 'The sum 1 + 2 + … + N.',
    intuition: 'Recursively: the sum up to N is N plus the sum up to N − 1. Directly: pair the smallest with the largest; every pair adds to N + 1.',
    bruteForce: 'Recursion sum(N) = N + sum(N − 1): O(N) time and O(N) stack.',
    optimal: 'The formula N(N + 1) / 2: O(1) time.',
    edgeCases: ['N = 1: the sum is 1.', 'N = 1,000: the recursion is 1,000 calls deep, still within JavaScript\'s stack.'],
    mistakes: ['A recursive version with no base case, which never stops.', 'Writing n * (n + 1 / 2), where the brackets make the division happen first.'],
    hints: ['If you knew the sum up to N − 1, how would you get the sum up to N?', 'What do 1 + N, 2 + (N − 1), … have in common?'],
    interview: 'Show the recursion for the recursion step, then mention the formula and why the stack makes recursion costlier.',
  },
  examples: [
    { name: 'N = 4', raw: { n: '4' }, why: '1 + 2 + 3 + 4 = 10.' },
    { name: 'Smallest', raw: { n: '1' }, why: 'One number.' },
    { name: 'N = 2', raw: { n: '2' }, why: '1 + 2 = 3.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, rand() < 0.7 ? 60 : 1000)) }),
};

// ───────────────────────────── Repeat digit sum (digital root) ─────────────────────────────

const rootBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Add the digits until one is left',
  idea: 'Do exactly what the task says: replace the number by the sum of its digits, and repeat while it has more than one digit.',
  listing: `function solve({ n }) {
  while (n >= 10) {
    let sum = 0;
    while (n > 0) {
      sum += n % 10;
      n = Math.floor(n / 10);
    }
    n = sum;
  }
  return n;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    fnNote('adds up the digits of n again and again until one digit is left'),
    N(2, 'Keeps going while n has two or more digits.', 'A single digit is the answer.', 'n >= 10 means at least two digits.', 'The formula answers without any loop (the optimal approach).', 'Repeating a step until a value is small enough.'),
    N(3, 'Starts this round\'s digit sum at 0.', 'Each round sums the current number\'s digits from scratch.', 'A fresh let per round.', 'Nothing simpler.', 'Accumulating inside a loop.'),
    N(4, 'Walks the digits of n from the right.', 'Every digit goes into the sum.', 'Runs while n still has digits.', 'Turning n into text works too.', 'Digit loops on any number.'),
    N(5, 'Adds the last digit to the sum.', 'n % 10 is the units digit.', 'sum += n % 10 adds it in place.', 'Nothing simpler.', 'Digit sums and checksums.'),
    N(6, 'Drops the last digit.', 'It has been added.', 'Math.floor(n / 10) removes the units digit.', 'Nothing simpler.', 'Digit loops on any number.'),
    N(8, 'Replaces n by the digit sum.', 'The next round works on the sum.', 'A plain assignment of the sum.', 'Nothing simpler.', 'Repeating a step on its own result.'),
    N(10, 'Returns the single digit that is left.', 'n is below 10 now.', 'A plain return of n.', 'Nothing else to compute.', 'The end of a repeat-until loop.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'The first round reads the d ≈ log10 n digits; after that the number has at most two digits, so the rest is constant.' },
  run({ n }, t) {
    let m = n;
    for (;;) {
      t.emit('round?', 2, m >= 10 ? `${S(m)} has more than one digit: sum its digits.` : `${S(m)} is a single digit: done.`, digitViz(m, 0), [['n', m]]);
      if (m < 10) break;
      let sum = 0;
      const start = m;
      let peeled = 0;
      t.emit('sum0', 3, `New round on ${S(start)}: sum = 0.`, digitViz(start, 0), [['sum', 0]]);
      for (;;) {
        t.emit('digits?', 4, m > 0 ? `${S(m)} still has digits.` : 'No digits left in this round.', digitViz(start, peeled), [['n', m], ['sum', sum]]);
        if (m <= 0) break;
        sum += m % 10;
        peeled++;
        t.emit('add', 5, `Add the digit ${S(m % 10)}: sum = ${S(sum)}.`, digitViz(start, peeled), [['sum', sum]]);
        m = Math.floor(m / 10);
        t.emit('drop', 6, `Drop that digit: n = ${S(m)}.`, digitViz(start, peeled), [['n', m]]);
      }
      m = sum;
      t.emit('next', 8, `n becomes the digit sum, ${S(m)}.`, digitViz(m, 0), [['n', m]]);
    }
    t.emit('return', 10, `Return the single digit ${S(m)}.`, digitViz(m, 0), [['answer', m]]);
    return m;
  },
};

export const digitalRoot: AlgorithmDef<In, number> = {
  id: 'digital-root',
  title: 'Add the digits until one digit is left',
  source: credit(965, 'Sum of Digits in a Given Number', 82, 'sum-of-digits-in-a-given-number'),
  family: 'math',
  catalogueIds: ['t0965'],
  ...oneNumber(0, 2147483647),
  optimalName: 'The digital-root formula 1 + (n − 1) mod 9',
  approaches: [rootBrute],
  listing: `function solve({ n }) {
  if (n === 0) {
    return 0;
  }
  return 1 + ((n - 1) % 9);
}`,
  syntaxLines: [4, 6],
  notes: [
    fnNote('adds up the digits of n again and again until one digit is left'),
    N(2, 'Handles n = 0 on its own.', 'Its answer is 0, but the formula below gives 9 − 9 … only for n ≥ 1.', 'A strict equality test.', 'Nothing simpler.', 'Guarding a formula outside its range.'),
    N(3, 'Returns 0 for n = 0.', 'The digit sum of 0 is 0.', 'An early return ends the function here.', 'Nothing else fits.', 'Special cases before a formula.'),
    N(5, 'Returns 1 + (n − 1) mod 9.', 'A number and its digit sum leave the same remainder when divided by 9 (10 ≡ 1 mod 9), so the final digit is fixed by n mod 9, with 9 instead of 0.', 'Subtracting 1 before the mod and adding it back maps multiples of 9 to 9.', 'Repeating the digit sum gives the same digit with more work.', 'Checksums such as "casting out nines".'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One subtraction, one remainder and one addition.' },
  run({ n }, t) {
    t.emit('zero?', 2, n === 0 ? 'n = 0: the answer is 0.' : `n = ${S(n)} is not 0: use the formula.`, digitViz(n, 0), [['n', n]]);
    if (n === 0) {
      t.emit('return', 3, 'Return 0: zero has digit sum 0.', digitViz(0, 0), [['answer', 0]]);
      return 0;
    }
    const out = 1 + ((n - 1) % 9);
    t.emit('formula', 5, `(${S(n)} − 1) mod 9 = ${S((n - 1) % 9)}; plus 1 gives ${S(out)}.`, digitViz(out, 0), [['answer', out]]);
    return out;
  },
  oracle: ({ n }) => {
    let s = S(n);
    while (s.length > 1) s = S([...s].reduce((a, c) => a + Number(c), 0));
    return Number(s);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), add up its digits; if the result has more than one digit, add up its digits again, and so on until a single digit is left. Return that digit.',
    inputFormat: 'One whole number n, from 0 to 2,147,483,647.',
    outputFormat: 'The single digit that is left.',
    intuition: 'Adding the digits never changes the remainder when dividing by 9. So the final digit is n mod 9, except that multiples of 9 end at 9 and 0 ends at 0.',
    bruteForce: 'Repeat the digit sum while the number has two or more digits.',
    optimal: 'n = 0 → 0, otherwise 1 + (n − 1) mod 9.',
    edgeCases: ['n = 0 → 0.', 'Multiples of 9 (such as 18, 999) → 9, not 0.', 'A single digit is already the answer.'],
    mistakes: ['Summing the digits only once (529 → 16 instead of 7).', 'Returning n mod 9, which gives 0 for multiples of 9.'],
    hints: ['What happens to the remainder after dividing by 9 when you add up the digits?', 'Which inputs need special care with a mod-9 formula?'],
    interview: 'Mention why 10 ≡ 1 (mod 9) makes the formula work.',
  },
  examples: [
    { name: 'Two rounds', raw: { n: '529' }, why: '5 + 2 + 9 = 16, then 1 + 6 = 7.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The special case.' },
    { name: 'Multiple of 9', raw: { n: '999' }, why: '27, then 9.' },
    { name: 'Largest', raw: { n: '2147483647' }, why: 'Ten digits.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 0, rand() < 0.5 ? 999 : 2147483647)) }),
};

// ───────────────────────────── Fibonacci ─────────────────────────────

const fibNaive: Approach<In, number> = {
  key: 'brute',
  name: 'Plain recursion from the definition',
  idea: 'F(n) = F(n − 1) + F(n − 2), with F(0) = 0 and F(1) = 1. Calling the function twice per step works, but the same values are recomputed again and again: the number of calls grows like 1.6ⁿ.',
  listing: `function solve({ n }) {
  if (n <= 1) {
    return n;
  }
  return solve({ n: n - 1 }) + solve({ n: n - 2 });
}`,
  syntaxLines: [4, 6],
  notes: [
    fnNote('returns the n-th Fibonacci number'),
    N(2, 'Checks for the base cases n = 0 and n = 1.', 'The recursion stops at the two starting values.', 'n <= 1 covers both.', 'Nothing simpler.', 'Base cases of a two-term recurrence.'),
    N(3, 'Returns n itself: F(0) = 0 and F(1) = 1.', 'Those are the defined starting values.', 'An early return ends this call.', 'Nothing else fits.', 'Base cases of a recurrence.'),
    N(5, 'Adds the two previous Fibonacci numbers, each worked out by its own call.', 'That is the definition of the sequence.', 'Both calls finish, then their results are added.', 'Remembering results (the better approach) stops the repeated work.', 'Tree-shaped recursion.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call makes two more, so the calls form a tree with about 1.6ⁿ nodes; the stack is at most n deep.' },
  run({ n }, t) {
    let calls = 0;
    const go = (k: number): number => {
      calls++;
      t.emit('call', 2, k <= 1 ? `Call #${S(calls)}: F(${S(k)}) is a base case.` : `Call #${S(calls)}: F(${S(k)}) needs F(${S(k - 1)}) and F(${S(k - 2)}).`, listViz([k]), [['n', k], ['calls', calls]]);
      if (k <= 1) {
        t.emit('base', 3, `F(${S(k)}) = ${S(k)}, a base case.`, listViz([k]), [['returns', k]]);
        return k;
      }
      const a = go(k - 1);
      const b = go(k - 2);
      t.emit('add', 5, `F(${S(k)}) = ${S(a)} + ${S(b)} = ${S(a + b)}.`, listViz([a, b, a + b], [2]), [['returns', a + b], ['calls', calls]]);
      return a + b;
    };
    return go(n);
  },
};

const fibMemo: Approach<In, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, but every F(k) is stored the first time it is worked out and looked up after that. Each value is computed once, so there are O(n) calls, but the memo and the call stack take O(n) memory.',
  listing: `function solve({ n }) {
  const memo = new Map();
  const fib = (k) => {
    if (k <= 1) {
      return k;
    }
    if (memo.has(k)) {
      return memo.get(k);
    }
    const value = fib(k - 1) + fib(k - 2);
    memo.set(k, value);
    return value;
  };
  return fib(n);
}`,
  syntaxLines: [6, 9, 13, 15],
  notes: [
    fnNote('returns the n-th Fibonacci number'),
    N(2, 'Creates the memo: a map from k to F(k).', 'Remembered values are not recomputed.', 'new Map(), filled as values are found.', 'An array of n + 1 slots works the same.', 'Memoisation: caching results of a pure function.'),
    N(3, 'Defines the recursive helper fib(k).', 'It can see the memo, which is shared by every call.', 'An arrow function that calls itself by name.', 'Nothing simpler.', 'Recursive helpers with shared state.'),
    N(4, 'Checks for the base cases k = 0 and k = 1.', 'The recursion stops there.', 'k <= 1 covers both.', 'Nothing simpler.', 'Base cases of a recurrence.'),
    N(5, 'Returns k itself for the base cases.', 'F(0) = 0 and F(1) = 1.', 'An early return ends this call.', 'Nothing else fits.', 'Base cases of a recurrence.'),
    N(7, 'Checks whether F(k) is already known.', 'A stored value can be returned at once.', 'memo.has(k) looks it up.', 'Nothing simpler.', 'Cache look-ups before work.'),
    N(8, 'Returns the stored value.', 'No need to recompute it.', 'memo.get(k) reads it back.', 'Nothing simpler.', 'Cache hits that skip work.'),
    N(10, 'Computes F(k) from the two previous values.', 'The definition, now with repeats answered from the memo.', 'Two recursive calls, then an addition.', 'Building upwards from 0 avoids recursion entirely (the optimal approach).', 'Top-down dynamic programming.'),
    N(11, 'Stores F(k) in the memo.', 'Later calls for k get it for free.', 'memo.set(k, value) records it.', 'Nothing simpler.', 'Filling a cache.'),
    N(12, 'Returns F(k) to its caller.', 'It is now known and stored.', 'A plain return of the value.', 'Nothing else to compute.', 'The end of a memoised call.'),
    N(14, 'Starts the recursion at n and returns its result.', 'F(n) is the answer.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each F(k) is computed once and looked up at most once more; the memo and the stack each hold up to n entries.' },
  run({ n }, t) {
    const memo = new Map<number, number>();
    const pic = () => listViz([...memo.values()]);
    t.emit('memo', 2, 'The memo starts empty.', listViz([0]), [['memo', '{}']]);
    t.emit('helper', 3, 'Define fib(k), which uses and fills the memo.', listViz([0]), [['n', n]]);
    const go = (k: number): number => {
      t.emit('base?', 4, k <= 1 ? `fib(${S(k)}) is a base case.` : `fib(${S(k)}): not a base case.`, pic(), [['k', k]]);
      if (k <= 1) {
        t.emit('base', 5, `fib(${S(k)}) = ${S(k)}.`, pic(), [['returns', k]]);
        return k;
      }
      const known = memo.has(k);
      t.emit('memo?', 7, known ? `F(${S(k)}) is already in the memo.` : `F(${S(k)}) is not in the memo yet.`, pic(), [['k', k]]);
      if (known) {
        const v = memo.get(k) ?? 0;
        t.emit('hit', 8, `Return the stored F(${S(k)}) = ${S(v)}.`, pic(), [['returns', v]]);
        return v;
      }
      const value = go(k - 1) + go(k - 2);
      t.emit('compute', 10, `F(${S(k)}) = F(${S(k - 1)}) + F(${S(k - 2)}) = ${S(value)}.`, pic(), [['value', value]]);
      memo.set(k, value);
      t.emit('store', 11, `Store F(${S(k)}) = ${S(value)} in the memo.`, pic(), [['memo size', memo.size]]);
      t.emit('return', 12, `fib(${S(k)}) returns ${S(value)}.`, pic(), [['returns', value]]);
      return value;
    };
    const out = go(n);
    t.emit('answer', 14, `The answer is F(${S(n)}) = ${S(out)}.`, pic(), [['answer', out]]);
    return out;
  },
};

export const fibonacci: AlgorithmDef<In, number> = {
  id: 'fibonacci',
  title: 'The n-th Fibonacci number',
  source: credit(299, 'Fibonacci Number', 83, 'fibonacci-number'),
  family: 'recursion',
  catalogueIds: ['t0299', 't1365', 't1401', 't1434'],
  ...oneNumber(0, 12, ' (The original allows up to 20; Odyssey stops at 12 because the plain recursion makes 465 calls at n = 12 and 21,891 at n = 20, too many steps to watch.)'),
  optimalName: 'Build upwards with two variables',
  approaches: [fibNaive, fibMemo],
  listing: `function solve({ n }) {
  let a = 0;
  let b = 1;
  for (let k = 0; k < n; k++) {
    [a, b] = [b, a + b];
  }
  return a;
}`,
  syntaxLines: [6, 8],
  notes: [
    fnNote('returns the n-th Fibonacci number'),
    N(2, 'Holds F(k) in a, starting with F(0) = 0.', 'Only the last two values are ever needed.', 'A let updated every step.', 'A full array of values works but uses O(n) memory.', 'Rolling variables in a recurrence.'),
    N(3, 'Holds F(k + 1) in b, starting with F(1) = 1.', 'It is the partner of a.', 'A let updated every step.', 'Nothing simpler.', 'Rolling variables in a recurrence.'),
    N(4, 'Steps forward n times.', 'Each step moves the pair from (F(k), F(k + 1)) to (F(k + 1), F(k + 2)).', 'A counting loop that runs n times; for n = 0 it does not run.', 'Recursion with a memo reaches the same values top-down.', 'Bottom-up dynamic programming.'),
    N(5, 'Shifts the pair forward one place.', 'The new a is the old b, and the new b is their sum.', 'Destructuring assigns both from the old values at once.', 'A temporary variable does the same in three lines.', 'Updating two values from each other.'),
    N(7, 'Returns a, which is now F(n).', 'After n steps a has moved from F(0) to F(n).', 'A plain return of a.', 'Nothing else to compute.', 'The end of a bottom-up loop.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n steps, each one addition, and only two numbers kept.' },
  run({ n }, t) {
    let a = 0;
    t.emit('a', 2, 'a = F(0) = 0.', listViz([0]), [['a', 0]]);
    let b = 1;
    t.emit('b', 3, 'b = F(1) = 1.', listViz([0, 1]), [['a', 0], ['b', 1]]);
    for (let k = 0; ; k++) {
      t.emit('loop', 4, k < n ? `Step ${S(k + 1)} of ${S(n)}.` : `All ${S(n)} steps done.`, listViz([a, b]), [['k', k], ['a', a], ['b', b]]);
      if (k >= n) break;
      [a, b] = [b, a + b];
      t.emit('shift', 5, `Now a = F(${S(k + 1)}) = ${S(a)} and b = F(${S(k + 2)}) = ${S(b)}.`, listViz([a, b], [1]), [['a', a], ['b', b]]);
    }
    t.emit('return', 7, `Return F(${S(n)}) = ${S(a)}.`, listViz([a], [0]), [['answer', a]]);
    return a;
  },
  oracle: ({ n }) => [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144][n] ?? NaN,
  format: (o) => S(o),
  teaching: {
    statement: 'The Fibonacci numbers start F(0) = 0, F(1) = 1, and each later one is the sum of the two before it. Given n from 0 to 12, return F(n).',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The n-th Fibonacci number.',
    intuition: 'The plain recursion recomputes the same values exponentially often. Remember each value once (memo), or simply walk upwards keeping the last two.',
    bruteForce: 'Plain recursion F(n − 1) + F(n − 2): exponential time.',
    optimal: 'Two variables stepped forward n times: O(n) time, O(1) memory.',
    edgeCases: ['n = 0 → 0 and n = 1 → 1, the base cases.', 'The plain recursion makes 465 calls at n = 12; watch how the memo cuts that.'],
    mistakes: ['Starting the sequence 1, 1 instead of 0, 1, which shifts every answer.', 'A memo created inside the helper, so it is empty on every call.'],
    hints: ['Draw the call tree for F(5). Which calls repeat?', 'To get the next value, which earlier values do you need?'],
    interview: 'Walk from naive recursion to memo to bottom-up; mention matrix exponentiation for O(log n).',
  },
  examples: [
    { name: 'n = 6', raw: { n: '6' }, why: 'F(6) = 8; the memo is used for repeats.' },
    { name: 'Zero', raw: { n: '0' }, why: 'Base case.' },
    { name: 'One', raw: { n: '1' }, why: 'Base case.' },
    { name: 'Largest', raw: { n: '12' }, why: 'F(12) = 144: 465 plain calls.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 0, 12)) }),
};

// ───────────────────────────── Recursive approaches for the recursion-step twins ─────────────────────────────
// The sheet repeats these problems in its recursion step so they can be solved recursively. Each twin
// below keeps its earlier problem's optimal listing and replaces the brute approach with the
// recursive one, so the recursion step really teaches recursion (audit defect D-006).

const qs = (c: string) => `'${c}'`;

const reverseStringRec: Approach<{ readonly s: string[] }, string[]> = {
  key: 'brute',
  name: 'Recursion: swap the ends, then reverse the inside',
  idea: 'Reversing s[i..j] is: swap s[i] and s[j], then reverse s[i + 1..j - 1]. When i meets or passes j there is nothing left to do. Each call shrinks the range by two, so about n / 2 calls wait on the call stack.',
  listing: `function solve({ s }) {
  const go = (i, j) => {
    if (i >= j) {
      return;
    }
    [s[i], s[j]] = [s[j], s[i]];
    go(i + 1, j - 1);
  };
  go(0, s.length - 1);
  return s;
}`,
  syntaxLines: [5, 8, 11],
  notes: [
    N(1, 'Declares solve, which reverses a list of characters in place.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list can be used by name.', 'A plain function with an inner helper keeps the recursion visible.', 'Recursive in-place reversal.'),
    N(2, 'Defines go(i, j), which reverses the part of s from i to j.', 'The recursive definition works on a range, not on the whole list.', 'An arrow function that can call itself by its name go.', 'Passing slices instead of indices would copy the list at every call.', 'Recursion over a shrinking index range.'),
    N(3, 'Checks for the base case: the range is empty or one character.', 'The recursion has to stop, and such a range is already reversed.', 'i >= j covers both an even and an odd length.', 'Testing i > j alone would swap the middle character with itself, which is harmless but wasted.', 'Base cases of two-pointer recursion.'),
    N(4, 'Returns without changing anything.', 'Nothing is left to reverse in this range.', 'An early return ends this call; the caller continues.', 'Nothing else fits.', 'Base cases that do no work.'),
    N(6, 'Swaps the two end characters of the range.', 'Each belongs where the other is.', 'Destructuring assignment swaps without a temporary.', 'A temporary variable takes three lines.', 'Swapping two entries.'),
    N(7, 'Reverses the inside of the range with a recursive call.', 'Once the ends are swapped, only s[i + 1..j - 1] is left.', 'The call works on a range two shorter; it returns when its base case is reached.', 'The two-pointer loop (the optimal approach) does the same swaps without the waiting calls.', 'Shrinking the problem by one step per call.'),
    N(9, 'Starts the recursion on the whole list.', 'The whole list is the range 0..n - 1.', 'One call; the rest happens inside go.', 'Nothing simpler.', 'Starting a recursive helper.'),
    N(10, 'Returns the same list, now reversed.', 'The tests read the changed list.', 'A plain return of the input list.', 'Returning nothing works when the caller keeps the list.', 'In-place updates.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'n / 2 swaps, and up to n / 2 + 1 calls wait on the call stack at once.' },
  run({ s: input }, t) {
    const s = [...input];
    const pic = (hot: number[] = []) => textViz([{ label: 's', text: s.join(''), hot }]);
    t.emit('def', 2, 'Define go(i, j): reverse s from position i to position j.', pic(), [['n', s.length]]);
    const go = (i: number, j: number): void => {
      t.emit('call', 3, i >= j ? `go(${S(i)}, ${S(j)}): the range is empty or one character.` : `go(${S(i)}, ${S(j)}): ${qs(s[i] ?? '')} and ${qs(s[j] ?? '')} must swap.`, pic(i < j ? [i, j] : []), [['i', i], ['j', j]]);
      if (i >= j) {
        t.emit('base', 4, 'Base case: return to the caller.', pic(), [['i', i], ['j', j]]);
        return;
      }
      const a = s[i] ?? '';
      s[i] = s[j] ?? '';
      s[j] = a;
      t.emit('swap', 6, `Swapped: s is now ${qs(s.join(''))}.`, pic([i, j]), [['s', [...s]]]);
      t.emit('rec', 7, `Reverse the inside: go(${S(i + 1)}, ${S(j - 1)}).`, pic(), [['i', i + 1], ['j', j - 1]]);
      go(i + 1, j - 1);
    };
    t.emit('start', 9, `go(0, ${S(s.length - 1)}) on the whole list.`, pic(), [['n', s.length]]);
    go(0, s.length - 1);
    t.emit('return', 10, `s is now ${qs(s.join(''))}.`, pic(), [['answer', [...s]]]);
    return s;
  },
};

const palindromeRec: Approach<{ readonly s: string }, boolean> = {
  key: 'brute',
  name: 'Recursion: the ends match and the inside is a palindrome',
  idea: 's[i..j] is a palindrome when s[i] equals s[j] and s[i + 1..j - 1] is a palindrome; an empty or one-letter range always is. Each call shrinks the range by two, so up to n / 2 calls wait on the call stack.',
  listing: `function solve({ s }) {
  const go = (i, j) => {
    if (i >= j) {
      return true;
    }
    if (s[i] !== s[j]) {
      return false;
    }
    return go(i + 1, j - 1);
  };
  return go(0, s.length - 1);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    N(1, 'Declares solve, which says whether the string reads the same forwards and backwards.', 'The playground and the tests call solve with the parsed string.', 'The input object is destructured so the string can be used by name.', 'A plain function with an inner helper keeps the recursion visible.', 'Recursive checks on a string.'),
    N(2, 'Defines go(i, j), which checks whether s[i..j] is a palindrome.', 'The recursive definition works on a range.', 'An arrow function that can call itself by its name go.', 'Passing substrings would copy the text at every call.', 'Recursion over a shrinking index range.'),
    N(3, 'Checks for the base case: the range is empty or one letter.', 'Such a range reads the same both ways, and the recursion has to stop.', 'i >= j covers even and odd lengths.', 'Nothing simpler.', 'Base cases of two-pointer recursion.'),
    N(4, 'Answers true for that range.', 'Every outer pair was already checked by the callers.', 'An early return hands true back up the chain of calls.', 'Nothing else fits.', 'Base cases that answer yes.'),
    N(6, 'Compares the two end letters of the range.', 'If they differ, the string cannot be a palindrome.', 'A strict inequality between two characters; case matters.', 'Comparing lower-cased letters would ignore case, which this problem does not.', 'Early exits in recursive checks.'),
    N(7, 'Answers false at once.', 'One mismatched pair is enough; the inside need not be checked.', 'The false travels back up through every waiting call.', 'Nothing simpler.', 'Short-circuiting a recursion.'),
    N(9, 'Checks the inside with a recursive call.', 'The ends match, so the answer is whatever the inside gives.', 'The call works on a range two shorter and its answer is returned unchanged.', 'The two-pointer loop (the optimal approach) does the same comparisons without the waiting calls.', 'Shrinking the problem by one step per call.'),
    N(11, 'Starts the recursion on the whole string.', 'The whole string is the range 0..n - 1.', 'One call; its answer is the result.', 'Nothing simpler.', 'Starting a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'At most n / 2 comparisons, and up to n / 2 + 1 calls wait on the call stack at once.' },
  run({ s }, t) {
    const pic = (hot: number[] = []) => textViz([{ label: 's', text: s, hot }]);
    t.emit('def', 2, 'Define go(i, j): is s from position i to position j a palindrome?', pic(), [['n', s.length]]);
    const go = (i: number, j: number): boolean => {
      t.emit('call', 3, i >= j ? `go(${S(i)}, ${S(j)}): the range is empty or one letter.` : `go(${S(i)}, ${S(j)}): compare ${qs(s[i] ?? '')} and ${qs(s[j] ?? '')}.`, pic(i < j ? [i, j] : []), [['i', i], ['j', j]]);
      if (i >= j) {
        t.emit('yes', 4, 'Base case: true.', pic(), [['returns', true]]);
        return true;
      }
      const differ = s[i] !== s[j];
      t.emit('cmp', 6, differ ? `${qs(s[i] ?? '')} ≠ ${qs(s[j] ?? '')}: the ends differ.` : `${qs(s[i] ?? '')} = ${qs(s[j] ?? '')}: the ends match.`, pic([i, j]), [['i', i], ['j', j]]);
      if (differ) {
        t.emit('no', 7, 'A mismatch: false.', pic([i, j]), [['returns', false]]);
        return false;
      }
      t.emit('rec', 9, `The answer is go(${S(i + 1)}, ${S(j - 1)}).`, pic(), [['i', i + 1], ['j', j - 1]]);
      return go(i + 1, j - 1);
    };
    const out = go(0, s.length - 1);
    t.emit('return', 11, `go(0, ${S(s.length - 1)}) answered ${S(out)}.`, pic(), [['answer', out]]);
    return out;
  },
};

const primeRec: Approach<In, boolean> = {
  key: 'brute',
  name: 'Recursion: try divisor d, then d + 1',
  idea: 'n ≥ 2 is prime when no d from 2 up to √n divides it. go(d) checks d and then asks go(d + 1), stopping with true once d² > n. At most about √n calls wait on the call stack (31 for n ≤ 1,000).',
  listing: `function solve({ n }) {
  const go = (d) => {
    if (d * d > n) {
      return true;
    }
    if (n % d === 0) {
      return false;
    }
    return go(d + 1);
  };
  return n >= 2 && go(2);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    fnNote('says whether n is prime'),
    N(2, 'Defines go(d), which says whether no divisor from d up to √n divides n.', 'The recursive definition moves one candidate divisor per call.', 'An arrow function that can call itself by its name go.', 'A loop over d does the same without waiting calls (the optimal approach).', 'Recursion over a counter.'),
    N(3, 'Checks for the base case: d is past √n.', 'A composite n has a divisor at most √n, so none is left to find.', 'd * d > n avoids a square root.', 'Stopping at d = n works but takes up to n calls.', 'Bounding a divisor search.'),
    N(4, 'Answers true: no divisor was found.', 'Every d from 2 up to √n failed to divide n.', 'An early return hands true back up the chain of calls.', 'Nothing else fits.', 'Base cases that answer yes.'),
    N(6, 'Tests whether d divides n.', 'A divisor between 2 and √n proves n is not prime.', 'n % d is 0 exactly when d divides n.', 'Nothing simpler.', 'Divisibility tests.'),
    N(7, 'Answers false at once.', 'One divisor is enough.', 'The false travels back up through every waiting call.', 'Nothing simpler.', 'Short-circuiting a recursion.'),
    N(9, 'Tries the next candidate with a recursive call.', 'd does not divide n, so the answer depends on the larger candidates.', 'The call works on d + 1 and its answer is returned unchanged.', 'The loop version avoids up to √n waiting calls.', 'Shrinking the problem by one step per call.'),
    N(11, 'Rules out 0 and 1, then starts the search at 2.', 'Primes are at least 2; 1 has only one divisor.', '&& stops before calling go when n < 2.', 'A separate if for n < 2 says the same in three lines.', 'Guarding a recursive helper.'),
  ],
  complexity: { time: 'O(√n)', space: 'O(√n)', reason: 'At most √n candidates, one call each, and all of them may wait on the call stack at once.' },
  run({ n }, t) {
    t.emit('def', 2, 'Define go(d): does no divisor from d up to √n divide n?', listViz([n]), [['n', n]]);
    const go = (d: number): boolean => {
      t.emit('call', 3, d * d > n ? `go(${S(d)}): ${S(d)}² = ${S(d * d)} > ${S(n)}, past √n.` : `go(${S(d)}): ${S(d)}² = ${S(d * d)} ≤ ${S(n)}, keep checking.`, listViz([n, d], [1]), [['d', d]]);
      if (d * d > n) {
        t.emit('yes', 4, 'No divisor up to √n: true.', listViz([n, d]), [['returns', true]]);
        return true;
      }
      const divides = n % d === 0;
      t.emit('mod', 6, `${S(n)} % ${S(d)} = ${S(n % d)}${divides ? ': d divides n.' : '.'}`, listViz([n, d], [1]), [['d', d]]);
      if (divides) {
        t.emit('no', 7, `${S(d)} divides ${S(n)}: false.`, listViz([n, d], [0, 1]), [['returns', false]]);
        return false;
      }
      t.emit('rec', 9, `The answer is go(${S(d + 1)}).`, listViz([n, d + 1], [1]), [['d', d + 1]]);
      return go(d + 1);
    };
    if (n < 2) {
      t.emit('small', 11, `n = ${S(n)} < 2: not prime, and go is never called.`, listViz([n]), [['answer', false]]);
      return false;
    }
    t.emit('start', 11, `n = ${S(n)} ≥ 2: start at go(2).`, listViz([n, 2], [1]), [['d', 2]]);
    const out = go(2);
    t.emit('done', 11, `The answer is ${S(out)}.`, listViz([n]), [['answer', out]]);
    return out;
  },
};

const reverseArrayRec: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Recursion: swap positions l and r, then reverse the inside',
  idea: 'Reversing nums[l..r] is: swap nums[l] and nums[r], then reverse nums[l + 1..r - 1]; an empty or one-element range is already reversed. About n / 2 calls wait on the call stack.',
  listing: `function solve({ nums }) {
  const go = (l, r) => {
    if (l >= r) {
      return;
    }
    [nums[l], nums[r]] = [nums[r], nums[l]];
    go(l + 1, r - 1);
  };
  go(0, nums.length - 1);
  return nums;
}`,
  syntaxLines: [5, 8, 11],
  notes: [
    N(1, 'Declares solve, which reverses the array in place.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the array can be used by name.', 'A plain function with an inner helper keeps the recursion visible.', 'Recursive in-place reversal.'),
    N(2, 'Defines go(l, r), which reverses nums from l to r.', 'The recursive definition works on a range of positions.', 'An arrow function that can call itself by its name go.', 'Passing slices would copy the array at every call.', 'Recursion over a shrinking index range.'),
    N(3, 'Checks for the base case: the range is empty or one element.', 'Such a range is already reversed, and the recursion has to stop.', 'l >= r covers even and odd lengths.', 'Nothing simpler.', 'Base cases of two-pointer recursion.'),
    N(4, 'Returns without changing anything.', 'Nothing is left to reverse in this range.', 'An early return ends this call; the caller continues.', 'Nothing else fits.', 'Base cases that do no work.'),
    N(6, 'Swaps the two end values of the range.', 'Each belongs where the other is.', 'Destructuring assignment swaps without a temporary.', 'A temporary variable takes three lines.', 'Swapping two entries.'),
    N(7, 'Reverses the inside with a recursive call.', 'Once the ends are swapped, only nums[l + 1..r - 1] is left.', 'The call works on a range two shorter and returns at its base case.', 'The two-pointer loop does the same swaps without waiting calls.', 'Shrinking the problem by one step per call.'),
    N(9, 'Starts the recursion on the whole array.', 'The whole array is the range 0..n - 1.', 'One call; the rest happens inside go.', 'Nothing simpler.', 'Starting a recursive helper.'),
    N(10, 'Returns the same array, now reversed.', 'The tests read the changed array.', 'A plain return of the input array.', 'Returning nothing works when the caller keeps the array.', 'In-place updates.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'n / 2 swaps, and up to n / 2 + 1 calls wait on the call stack at once.' },
  run({ nums: input }, t) {
    const a = [...input];
    t.emit('def', 2, 'Define go(l, r): reverse nums from position l to position r.', listViz(a), [['n', a.length]]);
    const go = (l: number, r: number): void => {
      t.emit('call', 3, l >= r ? `go(${S(l)}, ${S(r)}): the range is empty or one element.` : `go(${S(l)}, ${S(r)}): swap ${S(a[l] ?? 0)} and ${S(a[r] ?? 0)}.`, listViz(a, l < r ? [l, r] : [], { l, r }), [['l', l], ['r', r]]);
      if (l >= r) {
        t.emit('base', 4, 'Base case: return to the caller.', listViz(a), [['l', l], ['r', r]]);
        return;
      }
      const x = a[l] ?? 0;
      a[l] = a[r] ?? 0;
      a[r] = x;
      t.emit('swap', 6, `Swapped: [${a.join(', ')}].`, listViz(a, [l, r]), [['nums', [...a]]]);
      t.emit('rec', 7, `Reverse the inside: go(${S(l + 1)}, ${S(r - 1)}).`, listViz(a, [], { l: l + 1, r: r - 1 }), [['l', l + 1], ['r', r - 1]]);
      go(l + 1, r - 1);
    };
    t.emit('start', 9, `go(0, ${S(a.length - 1)}) on the whole array.`, listViz(a), [['n', a.length]]);
    go(0, a.length - 1);
    t.emit('return', 10, `nums is now [${a.join(', ')}].`, listViz(a), [['answer', [...a]]]);
    return a;
  },
};

const checkSortedRec: Approach<Nums, boolean> = {
  key: 'brute',
  name: 'Recursion: the first pair is in order and the rest is sorted',
  idea: 'nums[i..] is sorted when nums[i] ≤ nums[i + 1] and nums[i + 1..] is sorted; a range of one element always is. One call per pair, so up to n calls wait on the call stack.',
  listing: `function solve({ nums }) {
  const go = (i) => {
    if (i >= nums.length - 1) {
      return true;
    }
    if (nums[i] > nums[i + 1]) {
      return false;
    }
    return go(i + 1);
  };
  return go(0);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    N(1, 'Declares solve, which says whether the array never goes down.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the array can be used by name.', 'A plain function with an inner helper keeps the recursion visible.', 'Recursive checks on an array.'),
    N(2, 'Defines go(i), which says whether nums from i to the end is sorted.', 'The recursive definition works on a suffix.', 'An arrow function that can call itself by its name go.', 'Passing slices would copy the array at every call.', 'Recursion over a suffix.'),
    N(3, 'Checks for the base case: i is the last position (or past it).', 'A single element is sorted, and the recursion has to stop.', 'nums.length - 1 is the last index.', 'Nothing simpler.', 'Base cases of suffix recursion.'),
    N(4, 'Answers true for that suffix.', 'Every earlier pair was already checked by the callers.', 'An early return hands true back up the chain of calls.', 'Nothing else fits.', 'Base cases that answer yes.'),
    N(6, 'Checks the first pair of the suffix.', 'A larger value before a smaller one means the array is not sorted.', 'Equal neighbours are allowed: the order is non-decreasing.', 'Checking every pair (the earlier brute force) does far more comparisons.', 'Early exits in recursive checks.'),
    N(7, 'Answers false at once.', 'One descent is enough.', 'The false travels back up through every waiting call.', 'Nothing simpler.', 'Short-circuiting a recursion.'),
    N(9, 'Checks the rest with a recursive call.', 'This pair is in order, so the answer is whatever the rest gives.', 'The call works on a suffix one shorter and its answer is returned unchanged.', 'The loop version (the optimal approach) avoids up to n waiting calls.', 'Shrinking the problem by one step per call.'),
    N(11, 'Starts the recursion on the whole array.', 'The whole array is the suffix from 0.', 'One call; its answer is the result.', 'Nothing simpler.', 'Starting a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'At most n - 1 comparisons, and up to n calls wait on the call stack at once.' },
  run({ nums }, t) {
    t.emit('def', 2, 'Define go(i): is nums from position i to the end sorted?', listViz(nums), [['n', nums.length]]);
    const go = (i: number): boolean => {
      const last = i >= nums.length - 1;
      t.emit('call', 3, last ? `go(${S(i)}): ${S(i)} is the last position.` : `go(${S(i)}): check the pair at ${S(i)} and ${S(i + 1)}.`, listViz(nums, last ? [] : [i, i + 1], { i }), [['i', i]]);
      if (last) {
        t.emit('yes', 4, 'Base case: true.', listViz(nums), [['returns', true]]);
        return true;
      }
      const a = nums[i] ?? 0;
      const b = nums[i + 1] ?? 0;
      t.emit('cmp', 6, a > b ? `${S(a)} > ${S(b)}: a descent.` : `${S(a)} ≤ ${S(b)}: in order.`, listViz(nums, [i, i + 1], { i }), [['i', i]]);
      if (a > b) {
        t.emit('no', 7, 'Not sorted: false.', listViz(nums, [i, i + 1]), [['returns', false]]);
        return false;
      }
      t.emit('rec', 9, `The answer is go(${S(i + 1)}).`, listViz(nums, [], { i: i + 1 }), [['i', i + 1]]);
      return go(i + 1);
    };
    const out = go(0);
    t.emit('return', 11, `go(0) answered ${S(out)}.`, listViz(nums), [['answer', out]]);
    return out;
  },
};

// ───────────────────────────── Problems asked again in the recursion step ─────────────────────────────

export const factorialII: AlgorithmDef<In, number> = {
  ...factorial,
  id: 'factorial-ii',
  title: 'Factorial of a number (recursion step)',
  source: credit(921, 'Factorial of a Given Number', 75, 'factorial-of-a-given-number-ii'),
  catalogueIds: ['t0921', 't1417'],
  ...oneNumber(0, 15),
  oracle: ({ n }) => Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1),
  teaching: {
    ...factorial.teaching,
    statement: 'Given a whole number n from 0 to 15, return n! = 1 × 2 × … × n, with 0! = 1. The sheet asks for this in its recursion step; the brute approach is the recursive one.',
    interview: `${again('factorial (Basic Maths)')} 15! = 1,307,674,368,000 still fits exactly in a JavaScript number; in C++ or Java it needs a 64-bit type.`,
  },
  examples: [
    { name: 'n = 5', raw: { n: '5' }, why: '120.' },
    { name: 'Zero', raw: { n: '0' }, why: '0! = 1.' },
    { name: 'Largest', raw: { n: '15' }, why: '15! needs more than 32 bits.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 0, 15)) }),
};

export const sumArrayII: AlgorithmDef<Nums, number> = {
  ...sumArray,
  id: 'sum-array-ii',
  title: 'Sum of the elements of an array (recursion step)',
  source: credit(897, 'Sum of Array Elements II', 76, 'sum-of-array-elements-ii'),
  catalogueIds: ['t0897'],
  ...smallNums(0),
  teaching: { ...sumArray.teaching, inputFormat: 'A list of 1 to 16 whole numbers, each from 0 to 100.', interview: `${again('sum-array (Basic Arrays)')} The brute approach there is the recursive one.` },
  examples: [
    { name: 'Typical', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Five additions: 15.' },
    { name: 'Single', raw: { nums: '42' }, why: 'One element.' },
    { name: 'Zeros', raw: { nums: '0, 0, 7' }, why: 'Zeros add nothing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 16);
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, 100)).join(', ') };
  },
};

export const reverseStringI: typeof reverseString = {
  ...reverseString,
  id: 'reverse-string-i',
  title: 'Reverse a string (recursion step)',
  source: credit(294, 'Reverse a String I', 77, 'reverse-a-string-i'),
  catalogueIds: ['t0294'],
  approaches: [reverseStringRec],
  teaching: { ...reverseString.teaching, bruteForce: 'Recursively: swap the two ends, then reverse the inside; about n / 2 calls wait on the call stack. The two-pointer loop does the same swaps in O(1) memory.', interview: `${again('reverse-string (Basic Strings)')} Recursively: swap the ends, then reverse the inside.` },
};

export const stringPalindrome: typeof palindromeCheck = {
  ...palindromeCheck,
  id: 'string-palindrome',
  title: 'Is the string a palindrome? (recursion step)',
  source: credit(278, 'Check if String is Palindrome or Not', 78, 'check-if-string-is-palindrome-or-not-'),
  catalogueIds: ['t0278', 't1432'],
  approaches: [palindromeRec],
  teaching: { ...palindromeCheck.teaching, bruteForce: 'Recursively: the ends match and the inside is a palindrome; up to n / 2 calls wait on the call stack. Comparing from both ends in a loop needs O(1) memory.', interview: `${again('palindrome-check (Basic Strings)')} Recursively: the ends match and the inside is a palindrome.` },
};

export const checkPrimeII: typeof checkPrime = {
  ...checkPrime,
  id: 'check-prime-ii',
  title: 'Is the number prime? (recursion step)',
  source: credit(801, 'Check if a Number is Prime or Not', 79, 'check-if-a-number-is-prime-or-not'),
  catalogueIds: ['t0801'],
  limits: '1 ≤ n ≤ 1,000. (The original allows up to 10,000; Odyssey stops at 1,000 so the brute-force trace stays short enough to step through.)',
  approaches: [primeRec],
  teaching: { ...checkPrime.teaching, bruteForce: 'Recursively: go(d) tests divisor d and then asks go(d + 1), stopping once d² > n; at most about √n calls wait on the call stack (31 for n ≤ 1,000).', interview: `${again('check-prime (Basic Maths)')} Recursively: try divisor d, then d + 1, stopping when d² > n.` },
};

export const reverseArrayII: AlgorithmDef<Nums, number[]> = {
  ...reverseArray,
  id: 'reverse-array-ii',
  title: 'Reverse an array (recursion step)',
  source: credit(821, 'Reverse an array 2', 80, 'reverse-an-array-ii'),
  catalogueIds: ['t0821', 't1431'],
  ...smallNums(1),
  approaches: [reverseArrayRec],
  teaching: { ...reverseArray.teaching, bruteForce: 'Recursively: swap positions l and r, then reverse l + 1 to r − 1; about n / 2 calls wait on the call stack. The two-pointer loop needs O(1) memory.', interview: `${again('reverse-array (Basic Arrays)')} Recursively: swap positions l and r, then reverse l + 1 to r − 1.` },
  examples: [
    { name: 'Odd length', raw: { nums: '1, 2, 3, 4, 5' }, why: 'The middle stays put.' },
    { name: 'Repeats', raw: { nums: '1, 3, 3, 3, 5' }, why: 'Equal values swap harmlessly.' },
    { name: 'One element', raw: { nums: '7' }, why: 'Nothing to swap.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 16);
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, 100)).join(', ') };
  },
};

export const checkSortedII: AlgorithmDef<Nums, boolean> = {
  ...checkSorted,
  id: 'check-sorted-ii',
  title: 'Check whether an array is sorted (recursion step)',
  source: credit(333, 'Check if the Array is Sorted II', 81, 'check-if-the-array-is-sorted-ii'),
  catalogueIds: ['t0333', 't1430'],
  ...smallNums(1),
  approaches: [checkSortedRec],
  teaching: { ...checkSorted.teaching, bruteForce: 'Recursively: the first pair is in order and the rest is sorted; up to n calls wait on the call stack. A single loop over the pairs needs O(1) memory.', inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 100.', interview: `${again('check-sorted (Basic Arrays)')} Recursively: the first pair is in order and the rest is sorted.` },
  examples: [
    { name: 'Sorted', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Every pair is in order.' },
    { name: 'Not sorted', raw: { nums: '1, 2, 1, 4, 5' }, why: 'The pair (2, 1) breaks it.' },
    { name: 'Single value', raw: { nums: '42' }, why: 'Nothing to compare.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const vals = Array.from({ length: n }, () => randInt(rand, 1, 30));
    if (rand() < 0.5) vals.sort((a, b) => a - b);
    return { nums: vals.join(', ') };
  },
};
