import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import type { Tracer } from '../../tracer.js';

/**
 * Odyssey sheet positions 171–177 (recursion): count good numbers, reverse a stack, and the
 * subsequence pattern problems (sum K exists, count sum K, binary strings without "11",
 * combination sum). Position 173 is a learning item and has no problem here.
 */

const S = String;

// ───────────────────────────── A call-tree picture shared by the recursive runs ─────────────────────────────

interface CallNode {
  id: number;
  parent: number | null;
  label: string;
  note: string;
  state: 'active' | 'returned';
}

class CallTree {
  readonly frames: string[] = [];
  readonly tree: CallNode[] = [];
  readonly results: string[] = [];
  current: number | null = null;

  enter(frame: string, label: string, note: string): number {
    const id = this.tree.length;
    this.tree.push({ id, parent: this.current, label, note, state: 'active' });
    this.frames.push(frame);
    this.current = id;
    return id;
  }

  leave(id: number): void {
    this.frames.pop();
    const node = this.tree[id];
    if (node !== undefined) {
      node.state = 'returned';
      this.current = node.parent;
    }
  }

  viz(): Viz {
    return { kind: 'calls', frames: [...this.frames], tree: this.tree.map((n) => ({ ...n })), current: this.current, results: [...this.results] };
  }
}

const list = (xs: ReadonlyArray<number | string>) => `[${xs.join(', ')}]`;

// ───────────────────────────── 171. Count Good Numbers ─────────────────────────────

interface NIn {
  readonly n: number;
}

const EVEN_DIGITS = [0, 2, 4, 6, 8];
const PRIME_DIGITS = [2, 3, 5, 7];

const goodBrute: Approach<NIn, number> = {
  key: 'brute',
  name: 'Write out every digit string and test it',
  idea: 'Count x from 0 to 10ⁿ − 1, write it with exactly n digits (leading zeros kept), and test every position. It is obviously right, but there are 10ⁿ strings, so it only works for tiny n.',
  listing: `function solve({ n }) {
  const MOD = 1000000007;
  let count = 0;
  for (let x = 0; x < 10 ** n; x++) {
    const s = String(x).padStart(n, '0');
    if ([...s].every((c, i) => (i % 2 === 0 ? '02468' : '2357').includes(c))) {
      count++;
    }
  }
  return count % MOD;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    N(1, 'Declares solve, which counts the good digit strings of length n.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing needs to be stored between calls.', 'Any counting task where every candidate can be listed and checked.'),
    N(2, 'Names the modulus 1,000,000,007 the answer is reported in.', 'The real problem allows huge n, so the count is only asked for modulo this prime.', 'A plain constant; the count here stays tiny, so the remainder is taken once at the end.', 'Taking the remainder after every step is needed only when the count can grow large.', 'Every counting problem whose answer is "modulo 10^9 + 7".'),
    N(3, 'Starts the number of good strings found at zero.', 'Nothing has been tested yet, so nothing has been counted.', 'A let, because it grows by one for each good string.', 'A list of the good strings would also work but costs memory for no gain.', 'Counting matches while scanning candidates.'),
    N(4, 'Runs x through every number from 0 to 10ⁿ − 1.', 'Those numbers, written with n digits, are exactly all the digit strings of length n.', 'x < 10 ** n stops after the largest n-digit number, 99…9.', 'Nested loops, one per position, list the same strings but need n loops.', 'Enumerating every fixed-length code, such as all PINs of n digits.'),
    N(5, 'Writes x as a string of exactly n digits, with leading zeros.', 'Leading zeros are allowed in a good digit string, so "02" is a different string from "2".', 'padStart(n, "0") adds zeros on the left until the length is n.', 'Building the string digit by digit with % 10 works too but is longer.', 'Formatting numbers to a fixed width: times, codes, IDs.'),
    N(6, 'Tests every position: even indices need an even digit, odd indices a prime digit.', 'A string is good only if every single position follows its rule.', 'every() stops at the first digit that breaks the rule for its index.', 'A for loop with a flag does the same in more lines.', 'Validating every character of a code against a position rule.'),
    N(7, 'Counts the string because it passed the test.', 'This string is one of the good digit strings being counted.', 'count++ adds one to the running total in place.', 'Storing the string would also count it, but only the number is asked for.', 'Tallying matches in a scan.'),
    N(10, 'Returns the count, reduced modulo 1,000,000,007.', 'The answer is asked for modulo the prime, like the real problem.', 'The % operator gives the remainder; small counts are returned unchanged.', 'Nothing else is left to compute once every string has been tested.', 'Reporting a count in the form a judge expects.'),
  ],
  complexity: { time: 'O(n · 10ⁿ)', space: 'O(n)', reason: 'There are 10ⁿ digit strings and testing one reads its n digits; only the current string is held in memory.' },
  run({ n }, t) {
    const MOD = 1000000007;
    t.emit('mod', 2, 'MOD = 1,000,000,007, the modulus the count is reported in.', arrayViz([n]), [['n', n], ['MOD', MOD]]);
    let count = 0;
    t.emit('init', 3, 'count = 0: no good string has been found yet.', arrayViz([n]), [['count', 0]]);
    const total = 10 ** n;
    t.emit('loop', 4, `x will run from 0 to ${S(total - 1)}: all ${S(total)} digit strings of length ${S(n)}.`, arrayViz([n]), [['strings', total]]);
    for (let x = 0; x < total; x++) {
      const s = S(x).padStart(n, '0');
      const ds = [...s].map(Number);
      t.emit('build', 5, `x = ${S(x)} written with ${S(n)} digit(s) is "${s}".`, arrayViz(ds), [['x', x], ['s', s], ['count', count]]);
      const bad = ds.findIndex((d, i) => !(i % 2 === 0 ? EVEN_DIGITS : PRIME_DIGITS).includes(d));
      t.emit(
        'check',
        6,
        bad < 0
          ? `"${s}": every digit fits the rule for its index, so the string is good.`
          : `"${s}": digit ${S(ds[bad])} at index ${S(bad)} is not ${bad % 2 === 0 ? 'an even digit' : 'a prime digit'}, so it is not good.`,
        arrayViz(ds, bad < 0 ? { settled: ds.map((_, i) => i) } : { highlight: [bad] }),
        [['s', s], ['good', bad < 0]],
      );
      if (bad < 0) {
        count++;
        t.emit('count', 7, `Good string number ${S(count)}: count = ${S(count)}.`, arrayViz(ds, { settled: ds.map((_, i) => i) }), [['count', count]]);
      }
    }
    const out = count % MOD;
    t.emit('return', 10, `All strings tested: ${S(count)} are good, and ${S(count)} mod MOD = ${S(out)}.`, arrayViz([out]), [['answer', out]]);
    return out;
  },
};

export const countGoodNumbers: AlgorithmDef<NIn, number> = {
  id: 'count-good-numbers',
  title: 'Count good numbers',
  source: credit(327, 'Count Good Numbers', 171, 'count-good-numbers'),
  family: 'recursion',
  catalogueIds: ['t0327'],
  fields: [{ name: 'n', label: 'n (length)', hint: 'A whole number from 1 to 3.' }],
  limits:
    '1 ≤ n ≤ 3. (The original allows n up to 10^15, and the fast-power listing handles that; the brute force tries all 10ⁿ digit strings, so Odyssey stops at 3 to keep that trace short enough to step through.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 3);
    return n.ok ? { ok: true as const, input: { n: n.input } } : n;
  },
  optimalName: 'Count choices per position, then fast power',
  approaches: [goodBrute],
  listing: `function solve({ n }) {
  const MOD = 1000000007n;
  const power = (base, exp) => {
    if (exp === 0n) {
      return 1n;
    }
    const half = power(base, exp / 2n);
    const sq = (half * half) % MOD;
    return exp % 2n === 1n ? (sq * base) % MOD : sq;
  };
  const evens = BigInt(Math.ceil(n / 2));
  const odds = BigInt(Math.floor(n / 2));
  return Number((power(5n, evens) * power(4n, odds)) % MOD);
}`,
  syntaxLines: [6, 10, 14],
  notes: [
    N(1, 'Declares solve, which counts the good digit strings of length n.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so n can be used by name.', 'A plain function; the helper inside it is the interesting part.', 'Counting problems that reduce to a product of choices.'),
    N(2, 'Names the modulus 1,000,000,007 as a BigInt.', 'Two numbers below the modulus multiply to about 10^18, past the 2^53 limit where ordinary JavaScript numbers stay exact.', 'The n suffix makes a BigInt, whose arithmetic is exact at any size.', 'In C++ or Java a 64-bit long does the job; JavaScript needs BigInt for it.', 'Any modular arithmetic whose products can exceed 2^53.'),
    N(3, 'Defines power(base, exp), which returns base to the power exp modulo MOD.', 'n can be as large as 10^15, so multiplying one factor at a time is far too slow.', 'It calls itself on half the exponent, so it needs only about log₂(exp) calls.', 'A loop over the bits of exp (iterative fast power) is equally fast and avoids the call stack.', 'Modular inverses, RSA, matrix powers for recurrences.'),
    N(4, 'Checks for the base case: an exponent of 0.', 'The halving has to stop somewhere, and every number to the power 0 is 1.', 'A strict equality test against the BigInt zero 0n.', 'Stopping at exp = 1 also works but needs one more special case.', 'The base case of every divide-and-conquer power.'),
    N(5, 'Returns 1 for the exponent 0.', 'Anything raised to the power 0 is 1, the empty product.', 'An early return ends this call with the BigInt 1n.', 'Nothing else fits: 1 is the starting value of any product.', 'Base cases of products and powers.'),
    N(7, 'Works out base to the power exp / 2, rounded down, by a recursive call.', 'base^exp is that result squared, times one extra base when exp is odd.', 'BigInt division drops the remainder, so 5n / 2n is 2n.', 'Calling power(base, exp − 1) would be correct but take exp calls instead of log₂(exp).', 'Halving a problem and reusing the half: binary search, merge sort.'),
    N(8, 'Squares the half result, modulo MOD.', 'base^(2·⌊exp/2⌋) is the half result times itself.', 'The product is exact as a BigInt and is reduced at once so numbers stay small.', 'Reducing only at the end would let the numbers grow huge.', 'Keeping intermediate results bounded in modular arithmetic.'),
    N(9, 'Returns the square, times base once more when exp is odd.', 'An odd exponent lost one factor when it was halved; this puts it back.', 'exp % 2n tells odd from even; the ternary picks the right result.', 'Checking the lowest bit with exp & 1n works the same way.', 'Fast exponentiation in every language.'),
    N(11, 'Counts the even indices 0, 2, 4, … among the n positions.', 'Each even index has 5 choices: the even digits 0, 2, 4, 6, 8.', 'Indices start at 0, so there are ⌈n / 2⌉ of them, made a BigInt for power.', 'Counting them in a loop gives the same number in n steps.', 'Splitting positions by parity in counting problems.'),
    N(12, 'Counts the odd indices 1, 3, 5, … among the n positions.', 'Each odd index has 4 choices: the prime digits 2, 3, 5, 7.', 'There are ⌊n / 2⌋ of them, made a BigInt for power.', 'n minus the even count gives the same number.', 'Splitting positions by parity in counting problems.'),
    N(13, 'Returns 5^evens × 4^odds modulo MOD, as an ordinary number.', 'Positions are chosen independently, so the choices multiply (the rule of product).', 'Two fast powers, one product, one remainder, then Number() converts back.', 'Multiplying 5 and 4 alternately n times gives the same answer in O(n).', 'Counting strings, passwords or codes with a rule per position.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'Each fast power halves its exponent per call, so about log₂ n calls each, and that many frames wait on the call stack.' },
  run({ n }, t) {
    const calls = new CallTree();
    const MOD = 1000000007n;
    t.emit('mod', 2, 'MOD = 1,000,000,007 as a BigInt, so products stay exact.', calls.viz(), [['n', n]]);
    t.emit('helper', 3, 'Define power(base, exp): base to the power exp, modulo MOD, by halving exp.', calls.viz(), [['n', n]]);
    const power = (base: bigint, exp: bigint): bigint => {
      const id = calls.enter(`power(${S(base)}, ${S(exp)})`, `${S(base)}^${S(exp)}`, 'working');
      const node = calls.tree[id];
      t.emit(
        'call',
        4,
        exp === 0n ? `power(${S(base)}, 0): the exponent is 0, the base case.` : `power(${S(base)}, ${S(exp)}): the exponent is not 0, so halve it.`,
        calls.viz(),
        [['base', base], ['exp', exp]],
      );
      if (exp === 0n) {
        if (node !== undefined) node.note = '= 1';
        t.emit('one', 5, `power(${S(base)}, 0) returns 1: any number to the power 0 is 1.`, calls.viz(), [['returns', 1n]]);
        calls.leave(id);
        return 1n;
      }
      const half = power(base, exp / 2n);
      t.emit('half', 7, `Back in power(${S(base)}, ${S(exp)}): ${S(base)}^${S(exp / 2n)} came back as ${S(half)}.`, calls.viz(), [['base', base], ['exp', exp], ['half', half]]);
      const sq = (half * half) % MOD;
      t.emit('square', 8, `Square it: ${S(half)} × ${S(half)} = ${S(sq)} (mod MOD), which is ${S(base)}^${S(2n * (exp / 2n))}.`, calls.viz(), [['half', half], ['sq', sq]]);
      const odd = exp % 2n === 1n;
      const out = odd ? (sq * base) % MOD : sq;
      if (node !== undefined) node.note = `= ${S(out)}`;
      t.emit(
        'return',
        9,
        odd ? `${S(exp)} is odd, so multiply once more by ${S(base)}: power(${S(base)}, ${S(exp)}) = ${S(out)}.` : `${S(exp)} is even, so the square is the answer: power(${S(base)}, ${S(exp)}) = ${S(out)}.`,
        calls.viz(),
        [['returns', out]],
      );
      calls.leave(id);
      return out;
    };
    const evens = BigInt(Math.ceil(n / 2));
    t.emit('evens', 11, `${S(evens)} even index(es) among ${S(n)} position(s), 5 choices each.`, calls.viz(), [['evens', evens]]);
    const odds = BigInt(Math.floor(n / 2));
    t.emit('odds', 12, `${S(odds)} odd index(es) among ${S(n)} position(s), 4 choices each.`, calls.viz(), [['evens', evens], ['odds', odds]]);
    const a = power(5n, evens);
    calls.results.push(`5^${S(evens)} = ${S(a)}`);
    const b = power(4n, odds);
    calls.results.push(`4^${S(odds)} = ${S(b)}`);
    const out = Number((a * b) % MOD);
    t.emit('answer', 13, `${S(a)} × ${S(b)} = ${S(out)} good digit strings (mod MOD).`, calls.viz(), [['answer', out]]);
    return out;
  },
  oracle: ({ n }) => {
    // One position at a time: 5 choices at an even index, 4 at an odd one.
    let ways = 1;
    for (let i = 0; i < n; i++) ways = (ways * (i % 2 === 0 ? 5 : 4)) % 1000000007;
    return ways;
  },
  format: (o) => S(o),
  teaching: {
    statement:
      'A digit string is "good" when every digit at an even index (counting from 0) is even (0, 2, 4, 6, 8) and every digit at an odd index is a prime digit (2, 3, 5, 7). Leading zeros are allowed. Given n, return how many good digit strings of length n there are, modulo 1,000,000,007.',
    inputFormat: 'One whole number n, the length of the strings (1 to 3 here; the original allows up to 10^15).',
    outputFormat: 'The number of good digit strings of length n, modulo 1,000,000,007.',
    intuition: 'The positions do not affect each other: each even index has 5 choices and each odd index 4. So the count is 5^(even positions) × 4^(odd positions), and a big power is computed fast by squaring the half power.',
    bruteForce: 'List all 10ⁿ digit strings and test every position of each: O(n · 10ⁿ), hopeless past n ≈ 8.',
    optimal: 'Count the even and odd indices, then compute 5^⌈n/2⌉ × 4^⌊n/2⌋ with recursive fast power modulo the prime: O(log n).',
    edgeCases: ['n = 1: only index 0, which is even, so the answer is 5.', 'n = 2: one even and one odd index, so 5 × 4 = 20.', 'Huge n such as 10^15: the products pass 2^53, so exact 64-bit or BigInt arithmetic is needed.'],
    mistakes: ['Counting indices from 1 instead of 0, which swaps the 5s and 4s.', 'Multiplying two values near 10^9 in ordinary JavaScript numbers, which silently loses precision.', 'A power function that recurses on exp − 1, which needs n calls and overflows the stack for large n.'],
    hints: ['Does the digit chosen at one index limit the choices anywhere else?', 'How many even indices are there among 0 … n − 1?', 'How can x^n be built from x^(n/2)?'],
    interview: 'Spot the rule of product, then write fast power and talk about overflow: reduce after every multiplication and use 64-bit (or BigInt) products.',
  },
  examples: [
    { name: 'n = 2', raw: { n: '2' }, why: 'One even and one odd index: 5 × 4 = 20.' },
    { name: 'Smallest', raw: { n: '1' }, why: 'Only index 0: the five even digits, and power(4, 0) hits the base case at once.' },
    { name: 'Largest here', raw: { n: '3' }, why: '5 × 4 × 5 = 100 good strings out of 1,000.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 3)) }),
};

// ───────────────────────────── 172. Reverse a Stack ─────────────────────────────

interface StackIn {
  readonly stack: number[];
}

const stackViz = (st: ReadonlyArray<number>, highlight: number[] = []): Viz =>
  arrayViz(st, { marks: st.length > 0 ? { top: st.length - 1 } : {}, highlight });

const stackBrute: Approach<StackIn, number[]> = {
  key: 'brute',
  name: 'Pour into a spare list and back',
  idea: 'Pop every number into a separate list, then push them back in the order they came off. It is linear, but it uses an extra structure, which the original problem forbids: only recursion and stack operations are allowed.',
  listing: `function solve({ stack }) {
  const st = [...stack];
  const held = [];
  while (st.length > 0) {
    held.push(st.pop());
  }
  for (const x of held) {
    st.push(x);
  }
  return st;
}`,
  syntaxLines: [6, 9, 11],
  notes: [
    N(1, 'Declares solve, which reverses the stack it is given.', 'The playground and the tests call solve with the parsed input object.', 'The stack arrives as an array, bottom first, so its last element is the top.', 'A JavaScript array with push and pop is the usual stand-in for a stack.', 'Any task that has to turn a stack upside down.'),
    N(2, 'Copies the stack so the caller’s array is left unchanged.', 'The tests reuse the input; on the real problem the stack is changed in place.', 'The spread [...stack] makes a new array with the same numbers.', 'Changing the input directly is what the original asks, but a copy keeps the tests honest.', 'Working on a copy whenever the caller still needs its data.'),
    N(3, 'Creates the spare list the numbers are poured into.', 'This is the extra structure that makes the reversal easy.', 'An empty array that fills in the order the numbers come off the top.', 'The recursive approach uses the call stack instead of a visible list.', 'Moving items between two stacks, as in a two-stack queue.'),
    N(4, 'Keeps going while the stack still has numbers on it.', 'Every number has to be moved before any is put back.', 'The length check is made before each pop.', 'A counted for loop over the length works the same way.', 'Draining a stack or queue completely.'),
    N(5, 'Pops the top number and appends it to the spare list.', 'The top comes off first, so the spare list ends up in top-to-bottom order.', 'pop() removes and returns the last element; push() appends it.', 'Unshifting into the front of a list would reverse twice and change nothing.', 'Transferring items from one stack to another.'),
    N(7, 'Walks the spare list from its start, which is the old top.', 'Pushing in this order puts the old top at the bottom.', 'for…of visits the elements in index order.', 'An index loop over held gives the same order.', 'Rebuilding a structure in a chosen order.'),
    N(8, 'Pushes the number back onto the stack.', 'Each push lands above the previous one, so the order is flipped.', 'push() appends at the end, which is the top.', 'Nothing simpler: one push per number.', 'Refilling a stack from a list.'),
    N(10, 'Returns the reversed stack, bottom first.', 'The old top is now at the bottom and the old bottom on top.', 'A plain return of the array.', 'Nothing else to compute.', 'The end of an in-place style transform.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each number is popped once and pushed once, and the spare list holds all n of them at the end of the first loop.' },
  run({ stack }, t) {
    const st = [...stack];
    t.emit('copy', 2, `The stack, bottom to top: ${list(st)}; the top is ${S(st[st.length - 1])}.`, stackViz(st), [['st', st]]);
    const held: number[] = [];
    t.emit('held', 3, 'The spare list starts empty; numbers go there as they come off.', stackViz(st), [['held', held]]);
    for (;;) {
      t.emit('more?', 4, st.length > 0 ? `${S(st.length)} number(s) still on the stack: pop another.` : 'The stack is empty: every number is in the spare list.', stackViz(st), [['st', st], ['held', held]]);
      if (st.length === 0) break;
      const x = st.pop() ?? 0;
      held.push(x);
      t.emit('pour', 5, `Pop ${S(x)} off the top and append it: held = ${list(held)}.`, stackViz(st), [['st', st], ['held', held]]);
    }
    for (const x of held) {
      t.emit('next', 7, `Next in the spare list is ${S(x)}; it goes back on the stack.`, stackViz(st), [['x', x], ['held', held]]);
      st.push(x);
      t.emit('push', 8, `Push ${S(x)}: the stack is now ${list(st)}.`, stackViz(st, [st.length - 1]), [['st', st]]);
    }
    t.emit('return', 10, `Return the reversed stack ${list(st)}.`, stackViz(st), [['answer', st]]);
    return st;
  },
};

export const reverseStack: AlgorithmDef<StackIn, number[]> = {
  id: 'reverse-stack',
  title: 'Reverse a stack using recursion',
  source: credit(1027, 'Reverse a Stack', 172, 'reverse-a-stack'),
  family: 'recursion',
  catalogueIds: ['t1027'],
  fields: [{ name: 'stack', label: 'Stack (bottom to top)', hint: 'Up to 10 whole numbers from -100 to 100, commas between. The last one is the top.' }],
  limits: '1–10 numbers, each from -100 to 100, written bottom to top. (The original allows up to 100 numbers; Odyssey stops at 10 because the recursion makes about n²/2 calls.)',
  parse(raw) {
    const st = intList(raw['stack'], 'stack', { min: 1, max: 10, lo: -100, hi: 100 });
    return st.ok ? { ok: true as const, input: { stack: st.input } } : st;
  },
  optimalName: 'Recursion: pop, reverse the rest, insert at the bottom',
  approaches: [stackBrute],
  listing: `function solve({ stack }) {
  const st = [...stack];
  const insertAtBottom = (x) => {
    if (st.length === 0) {
      st.push(x);
      return;
    }
    const top = st.pop();
    insertAtBottom(x);
    st.push(top);
  };
  const reverse = () => {
    if (st.length === 0) {
      return;
    }
    const top = st.pop();
    reverse();
    insertAtBottom(top);
  };
  reverse();
  return st;
}`,
  syntaxLines: [7, 11, 15, 19, 22],
  notes: [
    N(1, 'Declares solve, which reverses the stack it is given.', 'The playground and the tests call solve with the parsed input object.', 'The stack arrives as an array, bottom first, so its last element is the top.', 'A JavaScript array with only push, pop and length stands in for a stack.', 'Interview tasks that allow only stack operations and recursion.'),
    N(2, 'Copies the stack so the caller’s array is left unchanged.', 'The tests reuse the input; on the real problem the stack is changed in place.', 'The spread [...stack] makes a new array; after this only push and pop are used.', 'Changing the input directly is what the original asks, but a copy keeps the tests honest.', 'Working on a copy whenever the caller still needs its data.'),
    N(3, 'Defines insertAtBottom(x), which slides x under everything on the stack.', 'A stack only lets you touch its top, so reaching the bottom needs the rest lifted off first.', 'It lifts the top, recurses, and puts the top back, so the call stack holds the lifted numbers.', 'With an extra list it would be a few pushes, but the rules allow only recursion.', 'Inserting into a sorted stack; sorting a stack with recursion.'),
    N(4, 'Checks whether the stack is empty.', 'On an empty stack the bottom is also the top, so x can simply go on.', 'The length check needs no popping.', 'Nothing simpler is available with stack operations.', 'The base case of every recursive stack helper.'),
    N(5, 'Pushes x onto the empty stack, making it the bottom.', 'This is where x was meant to end up.', 'push() appends the number at the end of the array, which is the top.', 'Nothing else fits: the stack is empty.', 'Base cases that do the real placement.'),
    N(6, 'Returns from this call of insertAtBottom.', 'x is placed, so the waiting calls can put their numbers back.', 'An early return skips the rest of the function.', 'An else branch around the rest would work but nests more.', 'Ending a recursion branch early.'),
    N(8, 'Lifts the current top off and keeps it in this call.', 'It must be out of the way for x to reach the bottom.', 'pop() removes the last element; the local variable top remembers it.', 'Storing it in an array would break the "no extra structure" rule.', 'Using the call stack as hidden storage.'),
    N(9, 'Inserts x at the bottom of what is left.', 'The smaller stack has the same bottom, so the same job applies to it.', 'The recursive call returns only after x has been placed.', 'A loop would need somewhere to keep the lifted numbers.', 'Recursion that shrinks a structure by one item per call.'),
    N(10, 'Puts the lifted number back on top.', 'Everything above x must return in its old order.', 'push() appends it, in the reverse order the calls lifted them.', 'Nothing simpler: each call restores exactly what it removed.', 'Undoing a change on the way back out of recursion.'),
    N(12, 'Defines reverse(), which reverses the whole stack.', 'Reversing is: take the top off, reverse the rest, then put the old top at the bottom.', 'It calls itself on a stack one number smaller each time.', 'Popping into a list and pushing back is easier but uses an extra structure.', 'Recursive problems that solve a smaller copy first.'),
    N(13, 'Checks whether the stack is empty.', 'An empty stack is already reversed, which ends the recursion.', 'The length check needs no popping.', 'Stopping at one number works too, since one number is its own reversal.', 'The base case of a recursion over a collection.'),
    N(14, 'Returns, because there is nothing left to reverse.', 'The waiting calls can now each place their number at the bottom.', 'An early return from the empty stack.', 'Nothing else fits.', 'Base cases of recursion over a collection.'),
    N(16, 'Takes the top number off and keeps it in this call.', 'It belongs at the bottom of the reversed stack.', 'pop() removes the last element; the local variable remembers it.', 'Nothing simpler with stack operations.', 'Using the call stack as hidden storage.'),
    N(17, 'Reverses the rest of the stack.', 'Once the smaller stack is reversed, only the held number is out of place.', 'The recursive call returns with the remaining numbers flipped.', 'An iterative version would need its own stack of held numbers.', 'Trusting the recursion to solve the smaller problem.'),
    N(18, 'Slides the held number under the reversed rest.', 'The old top must become the new bottom.', 'insertAtBottom does that with more recursion.', 'Pushing it on top would leave the stack unchanged.', 'Combining a solved smaller problem with one item.'),
    N(20, 'Starts the reversal of the whole stack.', 'Nothing has been reversed yet.', 'One top-level call does all the work.', 'Nothing else fits: the helpers are defined, now they run.', 'Kicking off a recursive procedure.'),
    N(21, 'Returns the reversed stack, bottom first.', 'The old top is now at the bottom and the old bottom on top.', 'A plain return of the array.', 'Nothing else to compute.', 'The end of an in-place style transform.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'reverse makes n calls and each insertAtBottom lifts every number below it, so about n²/2 pops in all; at most about 2n calls wait on the stack.' },
  run({ stack }, t) {
    const st = [...stack];
    t.emit('copy', 2, `The stack, bottom to top: ${list(st)}; the top is ${S(st[st.length - 1])}.`, stackViz(st), [['st', st]]);
    t.emit('def-insert', 3, 'Define insertAtBottom(x): lift the top, insert x lower down, put the top back.', stackViz(st), [['st', st]]);
    const insertAtBottom = (x: number): void => {
      t.emit('empty?', 4, st.length === 0 ? `insertAtBottom(${S(x)}): the stack is empty, so ${S(x)} can go straight on.` : `insertAtBottom(${S(x)}): the top is ${S(st[st.length - 1])}, so lift it first.`, stackViz(st), [['x', x], ['st', st]]);
      if (st.length === 0) {
        st.push(x);
        t.emit('place', 5, `Push ${S(x)}: it is now the bottom of the stack.`, stackViz(st, [0]), [['st', st]]);
        t.emit('back', 6, `insertAtBottom(${S(x)}) is done at this level and returns.`, stackViz(st), [['st', st]]);
        return;
      }
      const top = st.pop() ?? 0;
      t.emit('lift', 8, `Lift ${S(top)} off the top and hold it in this call.`, stackViz(st), [['top', top], ['st', st]]);
      t.emit('deeper', 9, `Now put ${S(x)} under the ${S(st.length)} number(s) still on the stack.`, stackViz(st), [['x', x], ['st', st]]);
      insertAtBottom(x);
      st.push(top);
      t.emit('restore', 10, `Put ${S(top)} back on top: the stack is ${list(st)}.`, stackViz(st, [st.length - 1]), [['st', st]]);
    };
    t.emit('def-reverse', 12, 'Define reverse(): take the top off, reverse the rest, insert the old top at the bottom.', stackViz(st), [['st', st]]);
    const reverse = (): void => {
      t.emit('empty?', 13, st.length === 0 ? 'reverse(): the stack is empty, already reversed.' : `reverse(): the top is ${S(st[st.length - 1])}, not empty yet.`, stackViz(st), [['st', st]]);
      if (st.length === 0) {
        t.emit('base', 14, 'Return: an empty stack needs no work, so the waiting calls take over.', stackViz(st), [['st', st]]);
        return;
      }
      const top = st.pop() ?? 0;
      t.emit('take', 16, `Take ${S(top)} off the top and hold it in this call.`, stackViz(st), [['top', top], ['st', st]]);
      t.emit('rest', 17, `Reverse the ${S(st.length)} number(s) below ${S(top)}.`, stackViz(st), [['st', st]]);
      reverse();
      t.emit('bottom', 18, `The rest is reversed (${list(st)}); now slide ${S(top)} under it.`, stackViz(st), [['top', top], ['st', st]]);
      insertAtBottom(top);
    };
    t.emit('start', 20, 'Start: reverse the whole stack.', stackViz(st), [['st', st]]);
    reverse();
    t.emit('return', 21, `Return the reversed stack ${list(st)}.`, stackViz(st), [['answer', st]]);
    return st;
  },
  oracle: ({ stack }) => stack.map((_, i) => stack[stack.length - 1 - i] ?? 0),
  format: (o) => `${list(o)} (bottom to top)`,
  teaching: {
    statement:
      'You are given a stack of whole numbers, written from bottom to top (the last number is the top). Reverse it, so the old top ends at the bottom, using recursion and only the stack operations push, pop and checking whether it is empty — no loops over it and no second list or queue.',
    inputFormat: 'The stack as a list of whole numbers, bottom first.',
    outputFormat: 'The reversed stack, also written bottom first.',
    intuition: 'Hold the top in a call, reverse what is below it, then slide the held number under everything. Sliding under needs recursion too: lift the top, slide under the rest, put the top back.',
    bruteForce: 'Pop everything into a spare list and push it back: O(n) time, but it uses the extra structure the rules forbid.',
    optimal: 'Two recursive helpers, reverse and insertAtBottom, with the call stack as the only storage: O(n²) time, O(n) stack.',
    edgeCases: ['A single number: it is already reversed.', 'Repeated values: equal numbers swap places harmlessly.', 'Negative numbers behave like any others.'],
    mistakes: ['Pushing the held number on top after reversing the rest, which leaves the stack as it was.', 'Forgetting to push the lifted top back in insertAtBottom, which loses numbers.', 'Reading the list top first, which flips the meaning of the output.'],
    hints: ['If the stack below the top were already reversed, where would the old top have to go?', 'How can you put a number at the bottom when you may only touch the top?', 'Let the call stack remember the numbers you lift off.'],
    interview: 'State why the extra-list solution is not allowed, then write reverse and insertAtBottom and explain the O(n²) cost; the same insert-helper idea sorts a stack recursively.',
  },
  examples: [
    { name: 'Four numbers', raw: { stack: '5, 9, 2, 7' }, why: 'Top 7 ends at the bottom: [7, 2, 9, 5].' },
    { name: 'One number', raw: { stack: '8' }, why: 'Already reversed; insertAtBottom places it on an empty stack.' },
    { name: 'Repeats and negatives', raw: { stack: '3, -1, 3' }, why: 'Equal values at both ends; the middle stays put.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const span = rand() < 0.3 ? 3 : 100;
    return { stack: Array.from({ length: n }, () => randInt(rand, -span, span)).join(', ') };
  },
};

// ───────────────────────────── 174 / 175 shared input ─────────────────────────────

interface SumIn {
  readonly nums: number[];
  readonly k: number;
}

const sumFields = [
  { name: 'nums', label: 'Numbers', hint: '1 to 6 whole numbers from 1 to 20, commas between.' },
  { name: 'k', label: 'k (target sum)', hint: 'A whole number from 1 to 40.' },
];
const sumLimits = '1–6 numbers, each from 1 to 20; 1 ≤ k ≤ 40. (The original allows 20 numbers up to 100 and k up to 2,000; Odyssey keeps them small so the 2ⁿ brute force and the k-wide table stay short enough to step through.)';

function parseSum(raw: Readonly<Record<string, string>>) {
  const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 20 });
  const k = intValue(raw['k'], 'k', 1, 40);
  if (!nums.ok && !k.ok) return { ok: false as const, errors: [...nums.errors, ...k.errors] };
  if (!nums.ok) return nums;
  if (!k.ok) return k;
  return { ok: true as const, input: { nums: nums.input, k: k.input } };
}

function generateSum(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 6);
  const nums = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.4 ? 5 : 20));
  let k = randInt(rand, 1, 40);
  if (rand() < 0.6) {
    const picked = nums.filter(() => rand() < 0.5).reduce((a, b) => a + b, 0);
    if (picked >= 1 && picked <= 40) k = picked;
  }
  return { nums: nums.join(', '), k: S(k) };
}

const bits = (mask: number, n: number) => mask.toString(2).padStart(n, '0');
const chosen = (mask: number, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => (mask & (1 << i)) !== 0);

/**
 * The bit-mask enumeration both brute forces share. `L` maps the listing's lines; `stop` says
 * whether to return true at the first match (the "exists" problem) or count them all.
 */
function maskRun(
  nums: ReadonlyArray<number>,
  k: number,
  t: Tracer,
  L: { n: number; count?: number | undefined; loop: number; sum0: number; inner: number; bit: number; add: number; test: number; hit: number; end: number },
  stop: boolean,
): { found: boolean; count: number } {
  const n = nums.length;
  t.emit('n', L.n, `n = ${S(n)}, so there are 2^${S(n)} − 1 = ${S((1 << n) - 1)} non-empty subsequences to try.`, arrayViz(nums), [['n', n]]);
  let count = 0;
  if (L.count !== undefined) t.emit('count0', L.count, 'count = 0: no subsequence with sum k found yet.', arrayViz(nums), [['count', 0]]);
  for (let mask = 1; ; mask++) {
    if (mask >= 1 << n) {
      t.emit('masks-done', L.loop, `mask reached 2^${S(n)} = ${S(1 << n)}: every non-empty subsequence has been tried.`, arrayViz(nums), [['count', count]]);
      break;
    }
    const pick = chosen(mask, n);
    t.emit('mask', L.loop, `mask = ${S(mask)} = ${bits(mask, n)} in binary: bit i set means nums[i] is in.`, arrayViz(nums, { highlight: pick }), [['mask', bits(mask, n)]]);
    let sum = 0;
    t.emit('sum0', L.sum0, `Start this subsequence’s sum at 0.`, arrayViz(nums, { highlight: pick }), [['sum', 0]]);
    t.emit('inner', L.inner, `Walk i over all ${S(n)} positions and add the chosen ones.`, arrayViz(nums, { highlight: pick }), [['mask', bits(mask, n)]]);
    for (let i = 0; i < n; i++) {
      const on = (mask & (1 << i)) !== 0;
      t.emit('bit', L.bit, on ? `Bit ${S(i)} is set: nums[${S(i)}] = ${S(nums[i])} is in.` : `Bit ${S(i)} is clear: nums[${S(i)}] = ${S(nums[i])} is left out.`, arrayViz(nums, { highlight: pick, marks: { i } }), [['i', i], ['sum', sum]]);
      if (on) {
        sum += nums[i] ?? 0;
        t.emit('add', L.add, `Add ${S(nums[i])}: sum = ${S(sum)}.`, arrayViz(nums, { highlight: pick, marks: { i } }), [['sum', sum]]);
      }
    }
    const vals = pick.map((i) => nums[i] ?? 0);
    t.emit('test', L.test, sum === k ? `${list(vals)} adds up to ${S(sum)}, which equals k = ${S(k)}.` : `${list(vals)} adds up to ${S(sum)}, not k = ${S(k)}.`, arrayViz(nums, { highlight: pick, settled: sum === k ? pick : [] }), [['sum', sum], ['k', k]]);
    if (sum === k) {
      count++;
      if (stop) {
        t.emit('found', L.hit, `Found one: ${list(vals)}. Return true.`, arrayViz(nums, { settled: pick }), [['answer', true]]);
        return { found: true, count };
      }
      t.emit('count', L.hit, `Match number ${S(count)}: ${list(vals)}. count = ${S(count)}.`, arrayViz(nums, { settled: pick }), [['count', count]]);
    }
  }
  t.emit('end', L.end, stop ? 'No subsequence adds up to k: return false.' : `Return the count: ${S(count)}.`, arrayViz(nums), stop ? [['answer', false]] : [['answer', count]]);
  return { found: false, count };
}

const maskNotes = {
  fn: (does: string) => N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the numbers and the target k.', 'A plain function: everything it needs arrives in the input object.', 'Subset problems over a short list of numbers.'),
  n: (line: number) => N(line, 'Stores how many numbers there are.', 'Each of the n numbers is either in or out, so there are 2ⁿ choices.', 'A const read from nums.length, used for the bit masks.', 'Reading nums.length every time works too but is noisier.', 'Bit-mask enumeration of subsets.'),
  loop: (line: number) => N(line, 'Runs mask over every number from 1 to 2ⁿ − 1.', 'Each mask’s binary digits pick one non-empty subsequence; 0 would be the empty one.', '1 << n is 2ⁿ, so the loop stops after the mask with all n bits set.', 'Recursion with take / skip lists the same subsequences in another order.', 'Trying every subset of a small set: features, items, flags.'),
  sum0: (line: number) => N(line, 'Starts the sum of this subsequence at 0.', 'Each mask is a different subsequence, so its sum starts fresh.', 'A let inside the outer loop resets on every mask.', 'Updating one running sum between masks (Gray code) is faster but much harder to read.', 'Accumulating inside a nested loop.'),
  inner: (line: number) => N(line, 'Walks i over every position 0 … n − 1.', 'Each position may or may not be in this subsequence.', 'A counting loop; the mask decides which positions count.', 'Looping only over set bits saves a little work but adds bit tricks.', 'Reading which members a bit mask selects.'),
  bit: (line: number) => N(line, 'Tests whether bit i of mask is set.', 'A set bit means nums[i] belongs to this subsequence.', '1 << i has only bit i set, and & keeps it only if mask has it too.', 'Converting mask to a binary string works but is slower.', 'Checking flags packed into an integer.'),
  add: (line: number) => N(line, 'Adds nums[i] to the sum.', 'nums[i] is in this subsequence, so it counts towards the total.', 'sum += nums[i] adds in place.', 'Nothing simpler for a running total.', 'Summing the chosen members of a subset.'),
  test: (line: number) => N(line, 'Compares the subsequence’s sum with k.', 'Only subsequences whose sum is exactly k are wanted.', 'A strict equality test once all n positions have been read.', 'Stopping early when sum passes k would save work, but this brute force checks everything.', 'Filtering enumerated candidates by a target.'),
};

// ───────────────────────────── 174. Check if a subsequence with sum K exists ─────────────────────────────

const existsBrute: Approach<SumIn, boolean> = {
  key: 'brute',
  name: 'Try every subsequence with a bit mask',
  idea: 'Every non-empty subsequence is one number from 1 to 2ⁿ − 1 read in binary. Add up each one and stop at the first sum equal to k. Up to 2ⁿ sums of n numbers each.',
  listing: `function solve({ nums, k }) {
  const n = nums.length;
  for (let mask = 1; mask < (1 << n); mask++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        sum += nums[i];
      }
    }
    if (sum === k) {
      return true;
    }
  }
  return false;
}`,
  syntaxLines: [8, 9, 12, 13, 15],
  notes: [
    maskNotes.fn('answers whether some subsequence adds up to k'),
    maskNotes.n(2),
    maskNotes.loop(3),
    maskNotes.sum0(4),
    maskNotes.inner(5),
    maskNotes.bit(6),
    maskNotes.add(7),
    maskNotes.test(10),
    N(11, 'Returns true as soon as one subsequence matches.', 'The question is only whether one exists, so the first match settles it.', 'An early return ends the function and skips the remaining masks.', 'Counting every match would answer a different question.', 'Existence searches that stop at the first witness.'),
    N(14, 'Returns false after every subsequence has been tried.', 'No mask gave the sum k, so no such subsequence exists.', 'Reached only when the outer loop ran out without returning.', 'Nothing else is left to try.', 'The "not found" result of an exhaustive search.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(1)', reason: 'Up to 2ⁿ − 1 masks, and adding up one mask reads all n positions; only a few numbers are kept.' },
  run({ nums, k }, t) {
    return maskRun(nums, k, t, { n: 2, loop: 3, sum0: 4, inner: 5, bit: 6, add: 7, test: 10, hit: 11, end: 14 }, true).found;
  },
};

const existsRec: Approach<SumIn, boolean> = {
  key: 'better',
  name: 'Take or skip each number, pruned',
  idea: 'Decide number by number whether it is in (take) or out (skip). Stop a branch as soon as its sum passes k — every number is positive, so it can only grow — and stop everything at the first match. Still 2ⁿ paths in the worst case.',
  listing: `function solve({ nums, k }) {
  const go = (i, sum) => {
    if (sum === k) {
      return true;
    }
    if (i === nums.length || sum > k) {
      return false;
    }
    if (go(i + 1, sum + nums[i])) {
      return true;
    }
    return go(i + 1, sum);
  };
  return go(0, 0);
}`,
  syntaxLines: [5, 8, 11, 13, 15],
  notes: [
    N(1, 'Declares solve, which answers whether some subsequence adds up to k.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the numbers and the target k.', 'A plain function holding one recursive helper.', 'Subsequence problems solved by recursion.'),
    N(2, 'Defines go(i, sum): can numbers from index i on, added to sum, reach k?', 'Each call makes one decision — about nums[i] — and leaves the rest to deeper calls.', 'i says which number is being decided; sum is the total of the numbers taken so far.', 'Passing a list of taken numbers works too, but only their sum matters here.', 'The take / skip pattern behind every subsequence problem.'),
    N(3, 'Checks whether the numbers taken so far already add up to k.', 'Then a subsequence with sum k exists and the search is over.', 'k is at least 1, so the empty start (sum 0) never counts by mistake.', 'Checking only at the end of the list would explore extra skips for nothing.', 'Early success in a search.'),
    N(4, 'Returns true: a matching subsequence has been found.', 'The question is only whether one exists.', 'The true travels back through every waiting call.', 'Nothing else is needed once a witness is found.', 'Existence searches that stop at the first witness.'),
    N(6, 'Stops this branch if no numbers are left or the sum is already past k.', 'With every number positive, a sum over k can never come back down.', 'Two conditions joined with ||; either one ends the branch.', 'Without the sum > k check the search is correct but explores hopeless branches.', 'Pruning: cutting branches that cannot lead to an answer.'),
    N(7, 'Returns false for this branch.', 'Nothing on this path can reach k.', 'The caller then tries its other choice.', 'Nothing else fits a dead end.', 'Dead ends in backtracking.'),
    N(9, 'First choice: take nums[i] into the subsequence and decide the rest.', 'Every subsequence containing nums[i] is found down this branch.', 'The call adds nums[i] to sum and moves to index i + 1.', 'Trying skip first works equally well; the answer is the same.', 'The "take" half of take / skip recursion.'),
    N(10, 'Returns true because the take branch found a match.', 'One match is enough, so the skip branch is not needed.', 'The true is passed straight up.', 'Exploring skip anyway would waste time.', 'Short-circuiting a search.'),
    N(12, 'Second choice: leave nums[i] out and decide the rest.', 'Every subsequence without nums[i] is found down this branch.', 'Its result, true or false, is this call’s answer.', 'Nothing else: with take and skip both tried, every option for nums[i] is covered.', 'The "skip" half of take / skip recursion.'),
    N(14, 'Starts with the first number and nothing taken.', 'No decisions have been made yet.', 'go(0, 0): index 0 and a sum of 0.', 'Nothing else fits as a starting point.', 'Kicking off a recursive search.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Two choices per number give up to 2ⁿ paths (pruning helps but does not change the worst case); the recursion is n + 1 calls deep.' },
  run({ nums, k }, t) {
    const calls = new CallTree();
    t.emit('def', 2, 'Define go(i, sum): decide about nums[i], given the sum taken so far.', calls.viz(), [['k', k]]);
    const go = (i: number, sum: number): boolean => {
      const id = calls.enter(`go(${S(i)}, ${S(sum)})`, `i=${S(i)}`, `sum ${S(sum)}`);
      const node = calls.tree[id];
      const done = (r: boolean) => {
        if (node !== undefined) node.note = `sum ${S(sum)} → ${S(r)}`;
        calls.leave(id);
        return r;
      };
      t.emit('hit?', 3, sum === k ? `go(${S(i)}, ${S(sum)}): the sum is exactly k = ${S(k)}.` : `go(${S(i)}, ${S(sum)}): the sum ${S(sum)} is not k = ${S(k)}.`, calls.viz(), [['i', i], ['sum', sum]]);
      if (sum === k) {
        calls.results.push(`sum ${S(k)} reached`);
        t.emit('true', 4, `Return true: the numbers taken add up to ${S(k)}.`, calls.viz(), [['returns', true]]);
        return done(true);
      }
      const dead = i === nums.length || sum > k;
      t.emit('dead?', 6, sum > k ? `sum ${S(sum)} is already past k = ${S(k)}: this branch can only grow.` : i === nums.length ? 'Every number has been decided and the sum is not k.' : `${S(nums.length - i)} number(s) left and the sum is below k: keep going.`, calls.viz(), [['i', i], ['sum', sum]]);
      if (dead) {
        t.emit('false', 7, `go(${S(i)}, ${S(sum)}) returns false: a dead end.`, calls.viz(), [['returns', false]]);
        return done(false);
      }
      const x = nums[i] ?? 0;
      t.emit('take', 9, `Take nums[${S(i)}] = ${S(x)}: try go(${S(i + 1)}, ${S(sum + x)}).`, calls.viz(), [['i', i], ['sum', sum]]);
      if (go(i + 1, sum + x)) {
        t.emit('pass-up', 10, `Taking ${S(x)} led to a match, so go(${S(i)}, ${S(sum)}) returns true.`, calls.viz(), [['returns', true]]);
        return done(true);
      }
      t.emit('skip', 12, `Taking ${S(x)} failed; skip it instead and try go(${S(i + 1)}, ${S(sum)}).`, calls.viz(), [['i', i], ['sum', sum]]);
      const r = go(i + 1, sum);
      t.emit('skip-back', 12, `Skipping ${S(x)} gave ${S(r)}, so go(${S(i)}, ${S(sum)}) returns ${S(r)}.`, calls.viz(), [['returns', r]]);
      return done(r);
    };
    t.emit('start', 14, 'Start: go(0, 0), nothing decided and nothing taken.', calls.viz(), [['k', k]]);
    const r = go(0, 0);
    t.emit('answer', 14, `The search answers ${S(r)}.`, calls.viz(), [['answer', r]]);
    return r;
  },
};

export const subsequenceSumKExists: AlgorithmDef<SumIn, boolean> = {
  id: 'subsequence-sum-k-exists',
  title: 'Is there a subsequence with sum K?',
  source: credit(996, 'Check if there exists a subsequence with sum K', 174, 'check-if-there-exists-a-subsequence-with-sum-k'),
  family: 'recursion',
  catalogueIds: ['t0996'],
  fields: sumFields,
  limits: sumLimits,
  parse: parseSum,
  optimalName: 'Table of reachable sums (subset-sum DP)',
  approaches: [existsBrute, existsRec],
  listing: `function solve({ nums, k }) {
  const can = new Array(k + 1).fill(false);
  can[0] = true;
  for (const x of nums) {
    for (let s = k; s >= x; s--) {
      if (can[s - x]) {
        can[s] = true;
      }
    }
  }
  return can[k];
}`,
  syntaxLines: [8, 9, 10, 12],
  notes: [
    N(1, 'Declares solve, which answers whether some subsequence adds up to k.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the numbers and the target k.', 'A plain function holding one table.', 'Subset-sum questions: budgets, partitions, change-making.'),
    N(2, 'Makes a table can[0 … k], all false.', 'can[s] will say whether some of the numbers seen so far add up to exactly s.', 'An array of k + 1 booleans; sums above k are never needed.', 'A Set of reachable sums works too but can hold sums far above k.', 'Dynamic programming over amounts.'),
    N(3, 'Marks the sum 0 as reachable.', 'Taking no numbers gives 0; every other sum is built on top of it.', 'can[0] = true seeds the table. k ≥ 1, so the empty choice is never the answer itself.', 'Seeding with each number on its own also works but needs a special case.', 'The base case of a subset-sum table.'),
    N(4, 'Takes the numbers one at a time.', 'After handling x, the table covers every subsequence of the numbers so far.', 'for…of visits each number once, in order.', 'The order of the numbers does not change the final table.', 'Adding items one by one to a knapsack table.'),
    N(5, 'Walks the sums s from k down to x.', 'Going downwards means can[s − x] still describes the table before x, so x is used at most once.', 'Sums below x cannot include x, so the loop stops at x.', 'Going upwards would let x be reused, which is a different problem (combination sum).', 'The 0/1 knapsack loop direction.'),
    N(6, 'Checks whether s − x was already reachable without x.', 'If it was, adding x to that subsequence reaches s.', 'A table lookup at index s − x, which is 0 or more.', 'Recomputing it by recursion repeats work the table saves.', 'Building a new state from a smaller one.'),
    N(7, 'Marks the sum s as reachable.', 'Some earlier subsequence plus x adds up to s.', 'A plain assignment; once true it stays true.', 'can[s] = can[s] || can[s − x] says the same thing in one line.', 'Updating a reachability table.'),
    N(11, 'Returns whether the sum k is reachable.', 'can[k] covers every subsequence of all the numbers.', 'A table lookup; true means some subsequence adds up to k.', 'Nothing else is left to compute.', 'Reading the answer off a DP table.'),
  ],
  complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'For each of the n numbers the inner loop touches at most k + 1 table cells, and the table is the only storage.' },
  run({ nums, k }, t) {
    const can: boolean[] = new Array<boolean>(k + 1).fill(false);
    const pic = (more: { s?: number | undefined; x?: number | undefined } = {}): Viz => {
      const marks: Record<string, number> = {};
      if (more.s !== undefined) marks['s'] = more.s;
      if (more.s !== undefined && more.x !== undefined) marks['s−x'] = more.s - more.x;
      return arrayViz(can.map((b) => (b ? 1 : 0)), { marks, settled: can.flatMap((b, i) => (b ? [i] : [])), highlight: more.s !== undefined ? [more.s] : [] });
    };
    t.emit('table', 2, `A table for the sums 0 … ${S(k)}; 1 will mean "reachable". Nothing is marked yet.`, pic(), [['k', k]]);
    can[0] = true;
    t.emit('seed', 3, 'Sum 0 is reachable by taking nothing.', pic(), [['can[0]', true]]);
    for (const x of nums) {
      t.emit('number', 4, `Next number: x = ${S(x)}. Every reachable sum s − ${S(x)} now also gives s.`, pic(), [['x', x]]);
      t.emit('sums', 5, x > k ? `x = ${S(x)} is bigger than k = ${S(k)}, so no sum up to k can use it: the loop does not run.` : `s will walk down from ${S(k)} to ${S(x)}, so ${S(x)} is used at most once.`, pic(), [['x', x]]);
      for (let s = k; s >= x; s--) {
        const yes = can[s - x] ?? false;
        t.emit('look', 6, yes ? `can[${S(s - x)}] is reachable, so ${S(s - x)} + ${S(x)} = ${S(s)} is too.` : `can[${S(s - x)}] is not reachable (yet), so it says nothing about ${S(s)}.`, pic({ s, x }), [['x', x], ['s', s]]);
        if (yes) {
          can[s] = true;
          t.emit('mark', 7, `Mark sum ${S(s)} as reachable.`, pic({ s, x }), [['s', s]]);
        }
      }
    }
    const out = can[k] ?? false;
    t.emit('return', 11, out ? `can[${S(k)}] is marked: some subsequence adds up to ${S(k)}.` : `can[${S(k)}] is not marked: no subsequence adds up to ${S(k)}.`, pic(), [['answer', out]]);
    return out;
  },
  oracle: ({ nums, k }) => {
    // Grow the set of sums of all non-empty subsequences, one number at a time.
    let sums = new Set<number>();
    for (const x of nums) sums = new Set([...sums, x, ...[...sums].map((s) => s + x)]);
    return sums.has(k);
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'Given a list of positive whole numbers and a target k, say whether some subsequence — any selection of the numbers, keeping or skipping each one — adds up to exactly k. Answer true or false.',
    inputFormat: 'A list of positive whole numbers, and the target k.',
    outputFormat: 'true if some subsequence adds up to k, otherwise false.',
    intuition: 'Each number is either in or out. Trying every combination is the obvious search; pruning stops sums that already passed k; a table of which sums are reachable avoids redoing the same sums.',
    bruteForce: 'Read every number 1 … 2ⁿ − 1 as a bit mask, add up the chosen numbers and stop at a match: O(n · 2ⁿ).',
    optimal: 'A table can[s] of reachable sums, updated once per number with s going down from k: O(n · k) time, O(k) memory. The pruned take / skip recursion is the middle step.',
    edgeCases: ['A single number equal to k: true.', 'k larger than the sum of all the numbers: false.', 'Numbers larger than k can never be used.'],
    mistakes: ['Counting the empty subsequence as a match for k = 0 when the task wants k ≥ 1.', 'Running the table loop upwards, which lets one number be used twice.', 'Pruning on sum > k when negative numbers are allowed; it is only safe because every number here is positive.'],
    hints: ['For each number there are exactly two choices.', 'Once the sum passes k, can it ever come back?', 'Which sums can be made from the first i numbers?'],
    interview: 'Start with take / skip recursion and its early return, then name the subset-sum DP (O(n · k)) and when each is better: tiny n favours recursion, small k favours the table.',
  },
  examples: [
    { name: 'Found', raw: { nums: '3, 1, 4, 2', k: '6' }, why: 'Several subsequences work, e.g. 4 + 2; the search stops at the first.' },
    { name: 'Not found', raw: { nums: '5, 7, 9', k: '4' }, why: 'Every number is bigger than k: every take branch is pruned at once.' },
    { name: 'One number', raw: { nums: '6', k: '6' }, why: 'The smallest list, and it matches by itself.' },
    { name: 'Odd target, even numbers', raw: { nums: '2, 4, 6', k: '13' }, why: 'Every sum is even, so 13 is out of reach; all masks are tried.' },
  ],
  generate: generateSum,
};

// ───────────────────────────── 175. Count all subsequences with sum K ─────────────────────────────

const countBrute: Approach<SumIn, number> = {
  key: 'brute',
  name: 'Try every subsequence with a bit mask and count',
  idea: 'Read every number from 1 to 2ⁿ − 1 as a bit mask, add up the numbers it picks, and count the masks whose sum is k. Every one of the 2ⁿ − 1 subsequences is summed from scratch.',
  listing: `function solve({ nums, k }) {
  const n = nums.length;
  let count = 0;
  for (let mask = 1; mask < (1 << n); mask++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        sum += nums[i];
      }
    }
    if (sum === k) {
      count++;
    }
  }
  return count;
}`,
  syntaxLines: [9, 10, 13, 14, 16],
  notes: [
    maskNotes.fn('counts the subsequences that add up to k'),
    maskNotes.n(2),
    N(3, 'Starts the number of matching subsequences at zero.', 'No subsequence has been tried yet.', 'A let, because it grows by one per match.', 'Collecting the matches in a list would also count them, at the cost of memory.', 'Tallying matches during an enumeration.'),
    maskNotes.loop(4),
    maskNotes.sum0(5),
    maskNotes.inner(6),
    maskNotes.bit(7),
    maskNotes.add(8),
    maskNotes.test(11),
    N(12, 'Counts this subsequence.', 'Its numbers add up to exactly k.', 'count++ adds one in place.', 'Nothing simpler for a tally.', 'Counting matches in an exhaustive search.'),
    N(15, 'Returns how many subsequences add up to k.', 'Every non-empty subsequence has been tried once.', 'A plain return of the tally.', 'Nothing else is left to compute.', 'The end of a counting enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(1)', reason: '2ⁿ − 1 masks, and adding up one mask reads all n positions; only a few numbers are kept.' },
  run({ nums, k }, t) {
    return maskRun(nums, k, t, { n: 2, count: 3, loop: 4, sum0: 5, inner: 6, bit: 7, add: 8, test: 11, hit: 12, end: 15 }, false).count;
  },
};

const countRec: Approach<SumIn, number> = {
  key: 'better',
  name: 'Take or skip each number, pruned, adding up the counts',
  idea: 'count(i, sum) is how many ways the numbers from index i on can finish the sum at k: the ways with nums[i] taken plus the ways with it skipped. Branches whose sum passed k return 0 at once. Still 2ⁿ paths in the worst case.',
  listing: `function solve({ nums, k }) {
  const count = (i, sum) => {
    if (sum > k) {
      return 0;
    }
    if (i === nums.length) {
      return sum === k ? 1 : 0;
    }
    return count(i + 1, sum + nums[i]) + count(i + 1, sum);
  };
  return count(0, 0);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    N(1, 'Declares solve, which counts the subsequences that add up to k.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the numbers and the target k.', 'A plain function holding one recursive helper.', 'Counting subsequences by recursion.'),
    N(2, 'Defines count(i, sum): how many ways to reach k using numbers from index i on.', 'Counting splits cleanly: ways with nums[i] plus ways without it.', 'i says which number is being decided; sum is the total taken so far.', 'Returning a list of subsequences would also work but the count is all that is asked.', 'The take / skip pattern, counting version.'),
    N(3, 'Checks whether the sum has already passed k.', 'Every number is positive, so the sum can only grow: this branch has no matches.', 'A comparison made before anything else in the call.', 'Without it the answer is the same but hopeless branches are explored to the end.', 'Pruning in counting searches.'),
    N(4, 'Returns 0 ways for this branch.', 'Nothing on this path can end at exactly k.', 'The 0 is added into the caller’s total.', 'Nothing else fits a dead end.', 'Dead ends in counting recursion.'),
    N(6, 'Checks whether every number has been decided.', 'Then this path is one complete subsequence.', 'i equals the length once the last number has been decided.', 'Checking sum === k earlier would miss later zero-sum ways if zeros were allowed.', 'The base case of a decision recursion.'),
    N(7, 'Returns 1 if this subsequence adds up to k, otherwise 0.', 'Each complete path is exactly one subsequence, counted once.', 'k ≥ 1, so the all-skipped path (sum 0) never counts.', 'Returning a boolean and converting it later is the same idea.', 'Turning leaves of a search tree into counts.'),
    N(9, 'Adds the ways with nums[i] taken to the ways with it skipped.', 'Every subsequence either contains nums[i] or not, never both, so the counts add.', 'Two recursive calls, one with nums[i] added to sum and one without.', 'Memoising on (i, sum) would avoid repeated work; the table approach does that bottom-up.', 'Counting by splitting into disjoint cases.'),
    N(11, 'Starts with the first number and nothing taken.', 'No decisions have been made yet.', 'count(0, 0): index 0 and a sum of 0.', 'Nothing else fits as a starting point.', 'Kicking off a recursive count.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Two calls per number give up to 2ⁿ paths (pruning helps but does not change the worst case); the recursion is n + 1 calls deep.' },
  run({ nums, k }, t) {
    const calls = new CallTree();
    t.emit('def', 2, 'Define count(i, sum): the ways to finish at k using numbers from index i on.', calls.viz(), [['k', k]]);
    const count = (i: number, sum: number): number => {
      const id = calls.enter(`count(${S(i)}, ${S(sum)})`, `i=${S(i)}`, `sum ${S(sum)}`);
      const node = calls.tree[id];
      const done = (r: number) => {
        if (node !== undefined) node.note = `sum ${S(sum)} → ${S(r)}`;
        calls.leave(id);
        return r;
      };
      t.emit('over?', 3, sum > k ? `count(${S(i)}, ${S(sum)}): ${S(sum)} is already past k = ${S(k)}.` : `count(${S(i)}, ${S(sum)}): ${S(sum)} is not past k = ${S(k)}.`, calls.viz(), [['i', i], ['sum', sum]]);
      if (sum > k) {
        t.emit('zero', 4, `Return 0: no way to come back down to ${S(k)}.`, calls.viz(), [['returns', 0]]);
        return done(0);
      }
      t.emit('end?', 6, i === nums.length ? `All ${S(nums.length)} numbers decided: this is one complete subsequence.` : `nums[${S(i)}] = ${S(nums[i])} is still to be decided.`, calls.viz(), [['i', i], ['sum', sum]]);
      if (i === nums.length) {
        const r = sum === k ? 1 : 0;
        if (r === 1) calls.results.push(`match #${S(calls.results.length + 1)}`);
        t.emit('leaf', 7, r === 1 ? `The sum is exactly ${S(k)}: return 1 way.` : `The sum is ${S(sum)}, not ${S(k)}: return 0 ways.`, calls.viz(), [['returns', r]]);
        return done(r);
      }
      const x = nums[i] ?? 0;
      t.emit('split', 9, `Count the ways with ${S(x)} taken (sum ${S(sum + x)}), then with it skipped (sum ${S(sum)}).`, calls.viz(), [['i', i], ['sum', sum]]);
      const a = count(i + 1, sum + x);
      const b = count(i + 1, sum);
      t.emit('add', 9, `Back in count(${S(i)}, ${S(sum)}): ${S(a)} way(s) taking ${S(x)} + ${S(b)} skipping it = ${S(a + b)}.`, calls.viz(), [['returns', a + b]]);
      return done(a + b);
    };
    t.emit('start', 11, 'Start: count(0, 0), nothing decided and nothing taken.', calls.viz(), [['k', k]]);
    const r = count(0, 0);
    t.emit('answer', 11, `In total ${S(r)} subsequence(s) add up to ${S(k)}.`, calls.viz(), [['answer', r]]);
    return r;
  },
};

export const countSubsequencesSumK: AlgorithmDef<SumIn, number> = {
  id: 'count-subsequences-sum-k',
  title: 'Count the subsequences with sum K',
  source: credit(1004, 'Count all subsequences with sum K', 175, 'count-all-subsequences-with-sum-k'),
  family: 'recursion',
  catalogueIds: ['t1004'],
  fields: sumFields,
  limits: sumLimits,
  parse: parseSum,
  optimalName: 'Table of ways per sum (counting subset-sum DP)',
  approaches: [countBrute, countRec],
  listing: `function solve({ nums, k }) {
  const ways = new Array(k + 1).fill(0);
  ways[0] = 1;
  for (const x of nums) {
    for (let s = k; s >= x; s--) {
      ways[s] += ways[s - x];
    }
  }
  return ways[k];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    N(1, 'Declares solve, which counts the subsequences that add up to k.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the numbers and the target k.', 'A plain function holding one table.', 'Counting subsets with a given total.'),
    N(2, 'Makes a table ways[0 … k], all zero.', 'ways[s] will count the subsequences of the numbers seen so far that add up to s.', 'An array of k + 1 counts; sums above k are never needed.', 'A Map from sum to count also works but can grow past k.', 'Counting with dynamic programming over amounts.'),
    N(3, 'Says there is one way to make the sum 0: take nothing.', 'Every subsequence is built by adding numbers to that empty start.', 'ways[0] = 1 seeds the table; k ≥ 1, so the empty one is never counted in the answer.', 'Seeding each number on its own needs special cases.', 'The base case of a counting table.'),
    N(4, 'Takes the numbers one at a time.', 'After handling x, ways covers every subsequence of the numbers so far.', 'for…of visits each number once, in order.', 'The order of the numbers does not change the final counts.', 'Adding items one by one to a knapsack table.'),
    N(5, 'Walks the sums s from k down to x.', 'Going downwards means ways[s − x] still counts subsequences without x, so x is used at most once.', 'Sums below x cannot include x, so the loop stops at x.', 'Going upwards would count x more than once — the unlimited-use version.', 'The 0/1 knapsack loop direction.'),
    N(6, 'Adds the ways to make s − x to the ways to make s.', 'Each subsequence making s − x, plus x, is a new subsequence making s.', 'ways[s] keeps its old count (without x) and gains the new ones (with x).', 'The take / skip recursion adds the same two cases, but recomputes them.', 'The counting recurrence behind coin change and subset sum.'),
    N(9, 'Returns the number of subsequences that add up to k.', 'ways[k] now covers every subsequence of all the numbers.', 'A single table lookup at index k.', 'Nothing else is left to compute.', 'Reading the answer off a DP table.'),
  ],
  complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'For each of the n numbers the inner loop touches at most k + 1 table cells, and the table is the only storage.' },
  run({ nums, k }, t) {
    const ways: number[] = new Array<number>(k + 1).fill(0);
    const pic = (s?: number | undefined, x?: number | undefined): Viz => {
      const marks: Record<string, number> = {};
      if (s !== undefined) marks['s'] = s;
      if (s !== undefined && x !== undefined) marks['s−x'] = s - x;
      return arrayViz(ways, { marks, highlight: s !== undefined ? [s] : [] });
    };
    t.emit('table', 2, `A table of counts for the sums 0 … ${S(k)}, all zero for now.`, pic(), [['k', k]]);
    ways[0] = 1;
    t.emit('seed', 3, 'One way to make 0: take nothing. ways[0] = 1.', pic(), [['ways[0]', 1]]);
    for (const x of nums) {
      t.emit('number', 4, `Next number: x = ${S(x)}. Each way to make s − ${S(x)} becomes a way to make s.`, pic(), [['x', x]]);
      t.emit('sums', 5, x > k ? `x = ${S(x)} is bigger than k = ${S(k)}: no sum up to k can use it, so the loop does not run.` : `s walks down from ${S(k)} to ${S(x)}, so ${S(x)} is used at most once.`, pic(), [['x', x]]);
      for (let s = k; s >= x; s--) {
        const before = ways[s] ?? 0;
        const add = ways[s - x] ?? 0;
        ways[s] = before + add;
        t.emit('add', 6, `ways[${S(s)}] = ${S(before)} + ways[${S(s - x)}] (${S(add)}) = ${S(before + add)}.`, pic(s, x), [['x', x], ['s', s], ['ways[s]', before + add]]);
      }
    }
    const out = ways[k] ?? 0;
    t.emit('return', 9, `ways[${S(k)}] = ${S(out)}: that many subsequences add up to ${S(k)}.`, pic(k), [['answer', out]]);
    return out;
  },
  oracle: ({ nums, k }) => {
    // Every subsequence by recursion on the rest of the list, counting exact hits.
    const all = (rest: ReadonlyArray<number>): number[] => (rest.length === 0 ? [0] : all(rest.slice(1)).flatMap((s) => [s, s + (rest[0] ?? 0)]));
    return all(nums).filter((s) => s === k).length;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of positive whole numbers and a target k, count the non-empty subsequences — selections of positions, keeping or skipping each one — whose numbers add up to exactly k. Equal numbers at different positions make different subsequences.',
    inputFormat: 'A list of positive whole numbers, and the target k.',
    outputFormat: 'How many subsequences add up to k.',
    intuition: 'The same take / skip tree as the yes-or-no version, but instead of stopping at the first match, add up the matches from both branches. A table of how many ways each sum can be made avoids recomputing shared sums.',
    bruteForce: 'Read every number 1 … 2ⁿ − 1 as a bit mask and count the masks whose chosen numbers add up to k: O(n · 2ⁿ).',
    optimal: 'A table ways[s], updated once per number with s going down from k: O(n · k) time, O(k) memory. The pruned take / skip recursion is the middle step.',
    edgeCases: ['No subsequence matches: the answer is 0.', 'Repeated values: [2, 2, 2] with k = 4 has 3 subsequences, one per pair of positions.', 'A single number equal to k: exactly 1.'],
    mistakes: ['Stopping at the first match, as in the yes-or-no version.', 'Counting the empty subsequence when k could be 0.', 'Running the table loop upwards, which counts the same number twice.'],
    hints: ['How does the yes-or-no recursion change if you add up the answers instead of stopping?', 'What should a complete path return when its sum is k, and when it is not?', 'How many ways can each sum be made from the first i numbers?'],
    interview: 'Show the count(i, sum) recursion, point out the repeated (i, sum) states, then memoise or build the O(n · k) table; the same recurrence counts coin-change ways.',
  },
  examples: [
    { name: 'Three ways', raw: { nums: '1, 2, 3, 4, 5', k: '5' }, why: '5, 1 + 4 and 2 + 3; many branches pass k and are pruned.' },
    { name: 'Repeated values', raw: { nums: '2, 2, 2', k: '4' }, why: 'Each pair of positions counts separately: 3.' },
    { name: 'None', raw: { nums: '7', k: '3' }, why: 'The only number is too big: 0.' },
    { name: 'All ones', raw: { nums: '1, 1, 1, 1, 1, 1', k: '3' }, why: 'Any 3 of 6 positions: 20 subsequences.' },
  ],
  generate: generateSum,
};

// ───────────────────────────── 176. Binary strings without consecutive 1s ─────────────────────────────

const noElevenBrute: Approach<NIn, string[]> = {
  key: 'brute',
  name: 'Write out every binary string and filter',
  idea: 'Count x from 0 to 2ⁿ − 1, write it in binary with n digits, and keep the strings with no "11" in them. Counting upwards lists them in increasing order, but all 2ⁿ strings are built even though most are thrown away.',
  listing: `function solve({ n }) {
  const out = [];
  for (let x = 0; x < (1 << n); x++) {
    const s = x.toString(2).padStart(n, '0');
    if (!s.includes('11')) {
      out.push(s);
    }
  }
  return out;
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    N(1, 'Declares solve, which lists the binary strings of length n with no two 1s side by side.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so n can be used by name.', 'A plain function returning a list of strings.', 'Generating all codes or patterns that obey a rule.'),
    N(2, 'Starts the list of good strings, empty.', 'Good strings are added to it as they are found.', 'An empty array that fills in increasing order.', 'Counting only would be cheaper, but the strings themselves are asked for.', 'Collecting the results of a filter.'),
    N(3, 'Runs x over every number from 0 to 2ⁿ − 1.', 'Written in binary with n digits, these are exactly all the binary strings of length n.', '1 << n is 2ⁿ; counting upwards gives the strings in increasing (lexicographic) order.', 'Recursion that appends 0 or 1 lists the same strings.', 'Enumerating every on/off pattern of n switches.'),
    N(4, 'Writes x in binary, padded with zeros to exactly n digits.', 'Strings like "001" need their leading zeros to have length n.', 'toString(2) gives binary; padStart(n, "0") adds the zeros on the left.', 'Building the digits with % 2 and / 2 works too but is longer.', 'Formatting numbers as fixed-width binary.'),
    N(5, 'Keeps the string only if it has no "11" in it.', 'Two 1s next to each other are exactly what the rule forbids.', 'includes() searches for the substring "11".', 'Checking each pair of neighbours in a loop is the same test spelled out.', 'Filtering strings by a forbidden pattern.'),
    N(6, 'Adds the good string to the list.', 'It obeys the rule, so it belongs in the answer.', 'push() appends it, keeping the increasing order.', 'Nothing simpler for collecting results.', 'Collecting matches of a filter.'),
    N(9, 'Returns the good strings, in increasing order.', 'Every string of length n has been tested once.', 'A plain return of the list.', 'Nothing else is left to compute.', 'The end of a generate-and-filter search.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n) besides the output', reason: 'All 2ⁿ strings of length n are built and searched, each in O(n); only one string is built at a time besides the answers.' },
  run({ n }, t) {
    const out: string[] = [];
    t.emit('init', 2, 'The list of good strings starts empty.', arrayViz([]), [['found', 0]]);
    t.emit('loop', 3, `x will run from 0 to ${S((1 << n) - 1)}: all ${S(1 << n)} binary strings of length ${S(n)}.`, arrayViz([]), [['n', n]]);
    for (let x = 0; x < 1 << n; x++) {
      const s = x.toString(2).padStart(n, '0');
      const ds = [...s].map(Number);
      t.emit('build', 4, `x = ${S(x)} in binary with ${S(n)} digit(s) is "${s}".`, arrayViz(ds), [['x', x], ['s', s]]);
      const at = s.indexOf('11');
      t.emit('check', 5, at < 0 ? `"${s}" has no two 1s side by side: keep it.` : `"${s}" has 1s side by side at positions ${S(at)} and ${S(at + 1)}: drop it.`, arrayViz(ds, at < 0 ? { settled: ds.map((_, i) => i) } : { highlight: [at, at + 1] }), [['s', s]]);
      if (at < 0) {
        out.push(s);
        t.emit('keep', 6, `Keep "${s}": ${S(out.length)} good string(s) so far.`, arrayViz(ds, { settled: ds.map((_, i) => i) }), [['found', out.length]]);
      }
    }
    t.emit('return', 9, `Return the ${S(out.length)} good strings, already in increasing order.`, arrayViz([]), [['answer', out.length]]);
    return out;
  },
};

export const binaryStringsNo11: AlgorithmDef<NIn, string[]> = {
  id: 'binary-strings-no-11',
  title: 'Binary strings without consecutive 1s',
  source: credit(924, 'Generate Binary Strings Without Consecutive 1s', 176, 'generate-binary-strings-without-consecutive-1s'),
  family: 'recursion',
  catalogueIds: ['t0924'],
  fields: [{ name: 'n', label: 'n (length)', hint: 'A whole number from 1 to 8.' }],
  limits: '1 ≤ n ≤ 8. (The original allows up to 20; Odyssey stops at 8 — 55 strings — so the brute force over all 2ⁿ strings stays short enough to step through.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 8);
    return n.ok ? { ok: true as const, input: { n: n.input } } : n;
  },
  optimalName: 'Build left to right, never putting 1 after 1',
  approaches: [noElevenBrute],
  listing: `function solve({ n }) {
  const out = [];
  const build = (s) => {
    if (s.length === n) {
      out.push(s);
      return;
    }
    build(s + '0');
    if (s.length === 0 || s[s.length - 1] === '0') {
      build(s + '1');
    }
  };
  build('');
  return out;
}`,
  syntaxLines: [7, 11, 12, 15],
  notes: [
    N(1, 'Declares solve, which lists the binary strings of length n with no two 1s side by side.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so n can be used by name.', 'A plain function holding one recursive builder.', 'Generating all valid patterns under a local rule.'),
    N(2, 'Starts the list of good strings, empty.', 'Each complete string is added when the builder reaches length n.', 'An empty array shared by every call of build.', 'Returning lists from each call and joining them also works but copies more.', 'Collecting results from a recursive search.'),
    N(3, 'Defines build(s), which extends the prefix s in every allowed way.', 'A good string is built one character at a time, checking the rule as it grows.', 's is the prefix so far; each call adds one character and recurses.', 'Generating all 2ⁿ strings and filtering wastes work on strings that are already bad.', 'Backtracking that never builds an invalid prefix.'),
    N(4, 'Checks whether the prefix already has n characters.', 'Then it is a complete good string.', 'A length comparison with n.', 'Counting the remaining characters instead is the same test.', 'The base case of a string-building recursion.'),
    N(5, 'Adds the finished string to the answer.', 'Every prefix that got this far obeyed the rule at every step.', 'push() appends it; strings arrive in increasing order.', 'Nothing simpler for collecting results.', 'Recording a leaf of a search tree.'),
    N(6, 'Returns from this call.', 'A complete string cannot be extended further.', 'An early return skips the extension code below.', 'An else branch around the rest would work but nests more.', 'Ending a recursion branch.'),
    N(8, 'Extends the prefix with 0 and builds onward.', 'A 0 can follow anything, so this choice is always allowed.', 'Trying 0 before 1 makes the strings come out in increasing order.', 'Trying 1 first would list them in decreasing order.', 'Choosing the smaller option first to get sorted output.'),
    N(9, 'Checks whether a 1 may come next: the prefix is empty or ends in 0.', 'A 1 right after a 1 would break the rule.', 's[s.length − 1] is the last character; an empty prefix has none.', 'Passing the last character as a second parameter avoids reading the string.', 'Pruning a branch before it is built.'),
    N(10, 'Extends the prefix with 1 and builds onward.', 'The rule allows it here, so every good string with a 1 at this spot is found below.', 'A second recursive call with one more character.', 'Nothing simpler: this is the only other choice.', 'The second branch of a two-choice recursion.'),
    N(13, 'Starts building from the empty prefix.', 'Nothing has been chosen yet.', 'One top-level call does all the work.', 'Starting from "0" and "1" separately also works but repeats code.', 'Kicking off a recursive generator.'),
    N(14, 'Returns the good strings, in increasing order.', 'Every allowed string of length n has been completed once.', 'A plain return of the shared list.', 'Nothing else is left to compute.', 'The end of a generator.'),
  ],
  complexity: { time: 'O(n · F(n + 2))', space: 'O(n) besides the output', reason: 'Only good prefixes are ever built, and there are F(n + 2) good strings (a Fibonacci number, about 1.6ⁿ), each costing O(n); the recursion is n + 1 calls deep.' },
  run({ n }, t) {
    const calls = new CallTree();
    const out: string[] = [];
    t.emit('init', 2, 'The list of good strings starts empty.', calls.viz(), [['n', n]]);
    t.emit('def', 3, 'Define build(s): extend the prefix s with 0, and with 1 when that is allowed.', calls.viz(), [['n', n]]);
    const build = (s: string): void => {
      const id = calls.enter(`build("${s}")`, s === '' ? '""' : s, `length ${S(s.length)}`);
      t.emit('full?', 4, s.length === n ? `"${s}" has ${S(n)} character(s): it is complete.` : `build("${s}"): length ${S(s.length)} is short of ${S(n)}.`, calls.viz(), [['s', s]]);
      if (s.length === n) {
        out.push(s);
        calls.results.push(s);
        t.emit('keep', 5, `Add "${s}" to the answer: ${S(out.length)} so far.`, calls.viz(), [['s', s], ['found', out.length]]);
        t.emit('return', 6, `build("${s}") returns: nothing more to add.`, calls.viz(), [['s', s]]);
        calls.leave(id);
        return;
      }
      t.emit('zero', 8, `A 0 is always allowed: build("${s}0").`, calls.viz(), [['s', s]]);
      build(`${s}0`);
      const ok = s.length === 0 || s[s.length - 1] === '0';
      t.emit('one?', 9, ok ? (s.length === 0 ? 'Back in build(""): the prefix is empty, so a 1 may start it.' : `Back in build("${s}"): it ends in 0, so a 1 may follow.`) : `Back in build("${s}"): it ends in 1, so another 1 is not allowed.`, calls.viz(), [['s', s]]);
      if (ok) {
        t.emit('one', 10, `Extend with 1: build("${s}1").`, calls.viz(), [['s', s]]);
        build(`${s}1`);
      }
      calls.leave(id);
    };
    t.emit('start', 13, 'Start from the empty prefix: build("").', calls.viz(), [['n', n]]);
    build('');
    t.emit('answer', 14, `Return the ${S(out.length)} good strings, in increasing order.`, calls.viz(), [['answer', out.length]]);
    return out;
  },
  oracle: ({ n }) => {
    // Level by level: extend every good string by 0, and by 1 unless it ends in 1; then sort.
    let level = [''];
    for (let step = 0; step < n; step++) level = level.flatMap((s) => (s.endsWith('1') ? [`${s}0`] : [`${s}0`, `${s}1`]));
    return [...level].sort();
  },
  format: (o) => `${S(o.length)} strings: ${o.join(' ')}`,
  teaching: {
    statement: 'Given n, list every string of n characters made of 0s and 1s in which no two 1s are next to each other. List them in increasing (lexicographic) order.',
    inputFormat: 'One whole number n, the length of the strings.',
    outputFormat: 'All such strings, in increasing order.',
    intuition: 'Build the string left to right. A 0 can always come next; a 1 only if the previous character is not 1. Trying 0 before 1 gives the strings in increasing order for free.',
    bruteForce: 'Write out all 2ⁿ binary strings and drop the ones containing "11": O(n · 2ⁿ).',
    optimal: 'Recursive building that never creates a bad prefix: only the F(n + 2) good strings are produced, each in O(n).',
    edgeCases: ['n = 1: both "0" and "1" are good.', 'n = 2: "00", "01", "10" — only "11" is excluded.', 'The count grows like the Fibonacci numbers: 2, 3, 5, 8, 13, …'],
    mistakes: ['Checking the rule only at the end, which builds every bad string too.', 'Trying 1 before 0, which lists the strings in decreasing order.', 'Forgetting that an empty prefix may start with 1.'],
    hints: ['What may follow a 0? What may follow a 1?', 'In which order should the two choices be tried to get sorted output?', 'How many good strings are there for n = 1, 2, 3, 4? Do you see a pattern?'],
    interview: 'Write the pruned recursion, point out the sorted order from trying 0 first, and mention that the count follows the Fibonacci recurrence.',
  },
  examples: [
    { name: 'n = 3', raw: { n: '3' }, why: '000, 001, 010, 100, 101: five strings; "11" prefixes are never built.' },
    { name: 'Smallest', raw: { n: '1' }, why: 'Both one-character strings are good.' },
    { name: 'n = 4', raw: { n: '4' }, why: 'Eight strings, the next Fibonacci number.' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 8)) }),
};

// ───────────────────────────── 177. Combination Sum ─────────────────────────────

interface ComboIn {
  readonly candidates: number[];
  readonly target: number;
}

function canonical(o: ReadonlyArray<ReadonlyArray<number>>): number[][] {
  const lex = (x: ReadonlyArray<number>, y: ReadonlyArray<number>): number => {
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const d = (x[i] ?? 0) - (y[i] ?? 0);
      if (d !== 0) return d;
    }
    return x.length - y.length;
  };
  return o.map((c) => [...c].sort((a, b) => a - b)).sort(lex);
}

const comboBrute: Approach<ComboIn, number[][]> = {
  key: 'brute',
  name: 'Try every count of every candidate',
  idea: 'For each candidate choose how many copies to use, from the most that fits under the target down to none, and only at the end add everything up and compare with the target. Every combination of counts is built, even those that overshot long before.',
  listing: `function solve({ candidates, target }) {
  const nums = [...candidates].sort((a, b) => a - b);
  const out = [];
  const pick = [];
  const go = (i) => {
    if (i === nums.length) {
      const sum = pick.reduce((a, b) => a + b, 0);
      if (sum === target) {
        out.push([...pick]);
      }
      return;
    }
    for (let c = Math.floor(target / nums[i]); c >= 0; c--) {
      pick.push(...new Array(c).fill(nums[i]));
      go(i + 1);
      pick.length -= c;
    }
  };
  go(0);
  return out;
}`,
  syntaxLines: [10, 12, 17, 18, 21],
  notes: [
    N(1, 'Declares solve, which lists every combination of candidates adding up to target.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the candidates and the target.', 'A plain function holding one recursive helper.', 'Enumerating multisets with a fixed total.'),
    N(2, 'Sorts a copy of the candidates, smallest first.', 'Sorted candidates make every combination come out in ascending order, and the list sorted.', 'The spread copies; the comparator sorts numerically, not as text.', 'Sorting each combination at the end works too but costs more.', 'Normalising input so output is canonical.'),
    N(3, 'Starts the list of combinations found, empty.', 'Each matching combination is added as it is found.', 'An empty array shared by every call.', 'Returning lists from each call and joining them copies more.', 'Collecting results from a recursive search.'),
    N(4, 'Holds the combination being built along the current path.', 'The numbers chosen so far, in ascending order.', 'One shared array changed in place and restored after each try.', 'A fresh array per call is simpler to reason about but copies more.', 'Backtracking with shared state.'),
    N(5, 'Defines go(i), which decides how many copies of nums[i] to use.', 'A combination is fully described by one count per candidate.', 'Each call fixes one count and leaves the rest to deeper calls.', 'Choosing one number at a time (the optimal approach) prunes much earlier.', 'Enumerating count vectors.'),
    N(6, 'Checks whether every candidate has a count.', 'Then pick is one complete combination, ready to be tested.', 'i equals the length once the last candidate has been decided.', 'Testing the sum earlier would prune — this brute force waits until the end.', 'The base case of an enumeration.'),
    N(7, 'Adds up the numbers in the combination.', 'Only now does the brute force look at the total.', 'reduce() sums the array, starting from 0.', 'Carrying the sum as a parameter avoids re-adding, which the optimal approach does.', 'Evaluating a complete candidate.'),
    N(8, 'Checks whether the total is exactly the target.', 'Only those combinations are wanted.', 'A strict equality test.', 'Nothing simpler.', 'Filtering enumerated candidates.'),
    N(9, 'Records a copy of the matching combination.', 'pick keeps changing as the search goes on, so a snapshot is needed.', '[...pick] copies it; it is already in ascending order.', 'Pushing pick itself would leave every entry pointing at the same array.', 'Recording a result from shared backtracking state.'),
    N(11, 'Returns from the complete combination.', 'Nothing is left to decide on this path.', 'An early return skips the loop below.', 'An else branch around the loop would work but nests more.', 'Ending a recursion branch.'),
    N(13, 'Tries every count c of nums[i], from the most that fits down to 0.', 'More copies of a smaller number first gives the answers in ascending order.', 'floor(target / nums[i]) is the largest count that does not pass target alone.', 'Counting upwards finds the same combinations in a different order.', 'Enumerating how many of an item to take.'),
    N(14, 'Puts c copies of nums[i] into the combination.', 'This path uses exactly c of them.', 'new Array(c).fill(nums[i]) makes the copies; spreading pushes them all.', 'A small loop pushing one at a time does the same.', 'Applying a multi-step choice in one go.'),
    N(15, 'Decides the counts of the remaining candidates.', 'Every combination with exactly c copies of nums[i] is found below.', 'A recursive call for the next candidate.', 'Nothing simpler: one call per count.', 'Recursion over a sequence of choices.'),
    N(16, 'Removes the c copies again.', 'The next count must start from the same combination.', 'Setting length shorter drops the last c elements.', 'Popping c times does the same in a loop.', 'Undoing a choice when backtracking.'),
    N(19, 'Starts with the first candidate and nothing chosen.', 'No counts have been decided yet.', 'One top-level call does all the work.', 'Nothing else fits as a starting point.', 'Kicking off a recursive search.'),
    N(20, 'Returns every combination found, in ascending order.', 'Every count vector has been tried once.', 'A plain return of the shared list.', 'Nothing else is left to compute.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(n · ∏(t / cᵢ + 1))', space: 'O(t / min c)', reason: 'Every candidate has up to t / cᵢ + 1 counts and every combination of counts is built and summed; the combination holds at most t / (smallest candidate) numbers.' },
  run({ candidates, target }, t) {
    const calls = new CallTree();
    const nums = [...candidates].sort((a, b) => a - b);
    t.emit('sort', 2, `Sorted candidates: ${list(nums)}.`, calls.viz(), [['nums', nums]]);
    const out: number[][] = [];
    t.emit('out', 3, 'No combination found yet.', calls.viz(), [['found', 0]]);
    const pick: number[] = [];
    t.emit('pick', 4, 'The combination being built starts empty.', calls.viz(), [['pick', pick]]);
    t.emit('def', 5, 'Define go(i): choose how many copies of nums[i] to use.', calls.viz(), [['target', target]]);
    const go = (i: number): void => {
      const id = calls.enter(`go(${S(i)})`, i < nums.length ? `${S(nums[i])}?` : 'end', list(pick));
      t.emit('end?', 6, i === nums.length ? `Every candidate has a count: the combination is ${list(pick)}.` : `go(${S(i)}): how many copies of ${S(nums[i])}?`, calls.viz(), [['i', i], ['pick', pick]]);
      if (i === nums.length) {
        const sum = pick.reduce((a, b) => a + b, 0);
        t.emit('sum', 7, `${list(pick)} adds up to ${S(sum)}.`, calls.viz(), [['sum', sum]]);
        t.emit('test', 8, sum === target ? `${S(sum)} equals the target ${S(target)}.` : `${S(sum)} is not the target ${S(target)}: discard it.`, calls.viz(), [['sum', sum], ['target', target]]);
        if (sum === target) {
          out.push([...pick]);
          calls.results.push(list(pick));
          t.emit('record', 9, `Record ${list(pick)}: ${S(out.length)} combination(s) so far.`, calls.viz(), [['found', out.length]]);
        }
        t.emit('return', 11, `go(${S(i)}) returns: this combination has been checked.`, calls.viz(), [['pick', pick]]);
        calls.leave(id);
        return;
      }
      const v = nums[i] ?? 1;
      for (let c = Math.floor(target / v); ; c--) {
        if (c < 0) {
          t.emit('counts-done', 13, `Every count of ${S(v)} has been tried; go(${S(i)}) returns.`, calls.viz(), [['i', i]]);
          break;
        }
        t.emit('count', 13, `Use ${S(c)} cop${c === 1 ? 'y' : 'ies'} of ${S(v)}.`, calls.viz(), [['i', i], ['c', c]]);
        for (let r = 0; r < c; r++) pick.push(v);
        t.emit('push', 14, `The combination is now ${list(pick)}.`, calls.viz(), [['pick', pick]]);
        t.emit('recurse', 15, i + 1 < nums.length ? `Next decide how many copies of ${S(nums[i + 1])}.` : 'No candidates left: check the total.', calls.viz(), [['pick', pick]]);
        go(i + 1);
        pick.length -= c;
        t.emit('undo', 16, `Back in go(${S(i)}): remove the ${S(c)} cop${c === 1 ? 'y' : 'ies'} of ${S(v)}; pick = ${list(pick)}.`, calls.viz(), [['pick', pick]]);
      }
      calls.leave(id);
    };
    t.emit('start', 19, 'Start with the first candidate: go(0).', calls.viz(), [['target', target]]);
    go(0);
    t.emit('answer', 20, out.length === 0 ? `No combination adds up to ${S(target)}: return an empty list.` : `Return the ${S(out.length)} combination(s), in ascending order.`, calls.viz(), [['found', out.length]]);
    return out;
  },
};

export const combinationSum: AlgorithmDef<ComboIn, number[][]> = {
  id: 'combination-sum',
  title: 'Combination sum',
  source: credit(26, 'Combination Sum', 177, 'combination-sum'),
  family: 'recursion',
  catalogueIds: ['t0026'],
  fields: [
    { name: 'candidates', label: 'Candidates', hint: '1 to 4 different whole numbers from 2 to 20, commas between.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 1 to 10.' },
  ],
  limits: '1–4 different candidates, each from 2 to 20; 1 ≤ target ≤ 10. (The original allows 30 candidates up to 40 and a target up to 40; Odyssey keeps it small because the brute force builds every combination of counts.)',
  parse(raw) {
    const c = intList(raw['candidates'], 'candidates', { min: 1, max: 4, lo: 2, hi: 20 });
    const tg = intValue(raw['target'], 'target', 1, 10);
    if (!c.ok && !tg.ok) return { ok: false as const, errors: [...c.errors, ...tg.errors] };
    if (!c.ok) return c;
    if (!tg.ok) return tg;
    if (new Set(c.input).size !== c.input.length) return err('candidates', 'The candidates must all be different.');
    return { ok: true as const, input: { candidates: c.input, target: tg.input } };
  },
  optimalName: 'Backtracking: pick the next number, stop when it no longer fits',
  approaches: [comboBrute],
  listing: `function solve({ candidates, target }) {
  const nums = [...candidates].sort((a, b) => a - b);
  const out = [];
  const pick = [];
  const go = (start, remain) => {
    if (remain === 0) {
      out.push([...pick]);
      return;
    }
    for (let j = start; j < nums.length && nums[j] <= remain; j++) {
      pick.push(nums[j]);
      go(j, remain - nums[j]);
      pick.pop();
    }
  };
  go(0, target);
  return out;
}`,
  syntaxLines: [9, 14, 15, 18],
  notes: [
    N(1, 'Declares solve, which lists every combination of candidates adding up to target.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into the candidates and the target.', 'A plain function holding one recursive helper.', 'Combination searches with unlimited reuse.'),
    N(2, 'Sorts a copy of the candidates, smallest first.', 'Sorted order lets the loop stop at the first number that is too big, and gives sorted output.', 'The spread copies; the comparator sorts numerically, not as text.', 'Without sorting, every candidate would have to be checked at every step.', 'Sorting to enable pruning.'),
    N(3, 'Starts the list of combinations found, empty.', 'Each combination is added when the remaining amount reaches 0.', 'An empty array shared by every call.', 'Returning lists from each call and joining them copies more.', 'Collecting results from a recursive search.'),
    N(4, 'Holds the combination being built along the current path.', 'The numbers chosen so far, never decreasing.', 'One shared array changed in place: push to choose, pop to undo.', 'A fresh array per call is simpler but copies on every step.', 'Backtracking with shared state.'),
    N(5, 'Defines go(start, remain): finish the combination using nums[start …] to make remain.', 'Starting at start, never before it, means each combination is built in one order only, so none repeats.', 'start can stay the same in the next call, which is what allows reuse.', 'Choosing counts per candidate (the brute force) builds many hopeless combinations.', 'Combinations without duplicates: the "start index" trick.'),
    N(6, 'Checks whether the target has been reached exactly.', 'Then pick is a complete combination.', 'remain counts down from target as numbers are chosen.', 'Summing pick each time gives the same test at more cost.', 'The success case of a target-sum search.'),
    N(7, 'Records a copy of the combination.', 'pick keeps changing as the search backtracks, so a snapshot is needed.', '[...pick] copies it; it is already in ascending order.', 'Pushing pick itself would leave every entry pointing at the same array.', 'Recording a result from shared backtracking state.'),
    N(8, 'Returns: a complete combination needs nothing more.', 'Adding anything would pass the target.', 'An early return skips the loop.', 'Letting the loop run would find nothing, since every number is at least 2.', 'Ending a recursion branch.'),
    N(10, 'Tries each next number from nums[start], while it still fits in remain.', 'Numbers are sorted, so once one is too big all later ones are too: the loop stops early.', 'Two conditions: still in range, and nums[j] ≤ remain.', 'Checking every number and skipping the big ones costs more.', 'Pruning a sorted choice list.'),
    N(11, 'Adds nums[j] to the combination.', 'This path uses nums[j] as its next number.', 'push() appends it to the shared array.', 'Nothing simpler for the "choose" step.', 'The choose step of choose–explore–unchoose.'),
    N(12, 'Finishes the combination from j on, with nums[j] taken off remain.', 'Passing j (not j + 1) lets the same number be used again.', 'The recursion goes at most target / (smallest number) deep.', 'Passing j + 1 would forbid reuse — the "use each once" variant.', 'The explore step, with reuse allowed.'),
    N(13, 'Removes nums[j] again.', 'The next try must start from the same combination.', 'pop() removes exactly what was pushed.', 'Copying pick for each call avoids the undo at the cost of memory.', 'The unchoose step of backtracking.'),
    N(16, 'Starts with every candidate allowed and the full target left.', 'Nothing has been chosen yet.', 'go(0, target): start at index 0, remain = target.', 'Nothing else fits as a starting point.', 'Kicking off a recursive search.'),
    N(17, 'Returns every combination found, in ascending order.', 'Each combination was recorded exactly once.', 'A plain return of the shared list; empty if none exists.', 'Nothing else is left to compute.', 'The end of a backtracking search.'),
  ],
  complexity: { time: 'O(2^(t / m) · t / m)', space: 'O(t / m)', reason: 'With m the smallest candidate, a combination has at most t / m numbers, so the search tree is at most t / m deep with exponentially many branches, and each recorded answer costs its length to copy.' },
  run({ candidates, target }, t) {
    const calls = new CallTree();
    const nums = [...candidates].sort((a, b) => a - b);
    t.emit('sort', 2, `Sorted candidates: ${list(nums)}.`, calls.viz(), [['nums', nums]]);
    const out: number[][] = [];
    t.emit('out', 3, 'No combination found yet.', calls.viz(), [['found', 0]]);
    const pick: number[] = [];
    t.emit('pick', 4, 'The combination being built starts empty.', calls.viz(), [['pick', pick]]);
    t.emit('def', 5, 'Define go(start, remain): finish the combination using nums[start …].', calls.viz(), [['target', target]]);
    const go = (start: number, remain: number): void => {
      const id = calls.enter(`go(${S(start)}, ${S(remain)})`, `${S(remain)} left`, list(pick));
      t.emit('done?', 6, remain === 0 ? `remain is 0: ${list(pick)} adds up to the target.` : `go(${S(start)}, ${S(remain)}): ${S(remain)} still to make.`, calls.viz(), [['start', start], ['remain', remain], ['pick', pick]]);
      if (remain === 0) {
        out.push([...pick]);
        calls.results.push(list(pick));
        t.emit('record', 7, `Record ${list(pick)}: ${S(out.length)} combination(s) so far.`, calls.viz(), [['found', out.length]]);
        t.emit('return', 8, `go(${S(start)}, 0) returns: the combination is complete.`, calls.viz(), [['pick', pick]]);
        calls.leave(id);
        return;
      }
      for (let j = start; ; j++) {
        const fits = j < nums.length && (nums[j] ?? 0) <= remain;
        if (!fits) {
          t.emit('stop', 10, j >= nums.length ? `No candidates left after index ${S(j - 1)}; go(${S(start)}, ${S(remain)}) returns.` : `${S(nums[j])} is bigger than ${S(remain)}, and every later candidate is bigger still: stop.`, calls.viz(), [['j', j], ['remain', remain]]);
          break;
        }
        const v = nums[j] ?? 0;
        t.emit('try', 10, `nums[${S(j)}] = ${S(v)} fits in ${S(remain)}: try it next.`, calls.viz(), [['j', j], ['remain', remain]]);
        pick.push(v);
        t.emit('push', 11, `Choose ${S(v)}: the combination is ${list(pick)}.`, calls.viz(), [['pick', pick]]);
        t.emit('recurse', 12, `Finish it from index ${S(j)} (so ${S(v)} may repeat) with ${S(remain - v)} left.`, calls.viz(), [['j', j], ['remain', remain - v]]);
        go(j, remain - v);
        pick.pop();
        t.emit('undo', 13, `Back in go(${S(start)}, ${S(remain)}): remove ${S(v)}; pick = ${list(pick)}.`, calls.viz(), [['pick', pick]]);
      }
      calls.leave(id);
    };
    t.emit('start', 16, `Start: go(0, ${S(target)}), every candidate allowed.`, calls.viz(), [['target', target]]);
    go(0, target);
    t.emit('answer', 17, out.length === 0 ? `No combination adds up to ${S(target)}: return an empty list.` : `Return the ${S(out.length)} combination(s), in ascending order.`, calls.viz(), [['found', out.length]]);
    return out;
  },
  oracle: ({ candidates, target }) => {
    // Coin-change table: ways[s] lists the combinations making s, adding one candidate kind at a time.
    const ways: number[][][] = Array.from({ length: target + 1 }, () => []);
    ways[0] = [[]];
    for (const c of candidates) {
      for (let s = c; s <= target; s++) {
        for (const w of ways[s - c] ?? []) ways[s]?.push([...w, c]);
      }
    }
    return canonical(ways[target] ?? []);
  },
  format: (o) => {
    const c = canonical(o);
    return c.length === 0 ? 'no combination' : `${S(c.length)} combination(s): ${c.map(list).join(' ')}`;
  },
  teaching: {
    statement:
      'Given a list of different whole numbers (candidates) and a target, list every combination of candidates that adds up to the target. A candidate may be used any number of times; two combinations differ when some number is used a different number of times. Odyssey lists each combination in ascending order and the combinations in ascending (lexicographic) order; an empty list means none exists.',
    inputFormat: 'A list of different whole numbers (the candidates), and the target.',
    outputFormat: 'Every combination adding up to the target, each written smallest first, sorted; or nothing.',
    intuition: 'Choose the next number, never going back to a smaller one, so each combination is built in one order only. Allow the same number again by not advancing the index. Sorted candidates let the loop stop as soon as a number no longer fits.',
    bruteForce: 'Choose a count for every candidate (from the most that fits down to 0) and only test the total at the end: every count vector is built, even ones that overshot early.',
    optimal: 'Backtracking with a start index and the remaining amount: each step tries numbers from the start index while they fit, recursing with the same index for reuse. Only partial combinations that can still fit are built.',
    edgeCases: ['No combination exists (e.g. candidates [2] and target 1): the answer is empty.', 'A candidate equal to the target is a combination on its own.', 'Candidates bigger than the target can never be used.'],
    mistakes: ['Restarting the loop at index 0 in every call, which produces the same combination in several orders.', 'Passing j + 1 instead of j, which forbids reusing a number.', 'Pushing pick instead of a copy, so every recorded combination ends up empty.'],
    hints: ['How can you make sure [2, 3] and [3, 2] are not both produced?', 'What changes in the recursive call so a number may be used again?', 'If the candidates are sorted and one is too big, what about the ones after it?'],
    interview: 'Explain the start-index trick against duplicates, reuse by passing j, and pruning by sorting; then contrast Combination Sum II (each number once, duplicates in input).',
  },
  examples: [
    { name: 'Two ways', raw: { candidates: '5, 3, 4', target: '8' }, why: '3 + 5 and 4 + 4; the input is unsorted and 4 is reused.' },
    { name: 'None', raw: { candidates: '2', target: '1' }, why: 'The only candidate is too big: an empty answer.' },
    { name: 'Repeats', raw: { candidates: '2, 3', target: '6' }, why: '2 + 2 + 2 and 3 + 3: reuse of each number.' },
    { name: 'Equal to target', raw: { candidates: '7', target: '7' }, why: 'A single candidate that is the target itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const hi = rand() < 0.7 ? 8 : 20;
    const c: number[] = [];
    while (c.length < n) {
      const v = randInt(rand, 2, hi);
      if (!c.includes(v)) c.push(v);
    }
    return { candidates: c.join(', '), target: S(randInt(rand, 1, 10)) };
  },
};
