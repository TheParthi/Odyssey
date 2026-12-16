import { intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { N, credit } from '../maths/kit.js';

/** Bit Manipulation basics of the Odyssey sheet (positions 240–246). */

const S = String;

type Row = { label: string; value: number };

/** Numbers drawn as rows of bits, lowest bit on the right. `hot` is the row this step produced. */
function bitsPic(width: number, rows: Row[], hot: number | null): Viz {
  return { kind: 'bits', width, rows, hot };
}

/** Parses two whole-number fields, each with its own range. */
function twoInts<A extends string, B extends string>(
  raw: Readonly<Record<string, string>>,
  a: A,
  aLo: number,
  aHi: number,
  b: B,
  bLo: number,
  bHi: number,
): Parsed<Record<A | B, number>> {
  const x = intValue(raw[a], a, aLo, aHi);
  if (!x.ok) return x;
  const y = intValue(raw[b], b, bLo, bHi);
  if (!y.ok) return y;
  return { ok: true, input: { [a]: x.input, [b]: y.input } as Record<A | B, number> };
}

const yesNo = (o: boolean): string => (o ? 'true' : 'false');

// ───────────────────────────── 240 · Check if the i-th bit is set ─────────────────────────────

interface IthIn {
  readonly n: number;
  readonly i: number;
}

const ITH_W = 16;

const ithBrute: Approach<IthIn, boolean> = {
  key: 'brute',
  name: 'Write n in binary and read one character',
  idea: 'Turn n into its base-2 text and read the character that sits i places from the right end. It works, but it builds a whole string just to look at one bit.',
  listing: `function solve({ n, i }) {
  const bin = n.toString(2);
  const pos = bin.length - 1 - i;
  if (pos < 0) {
    return false;
  }
  return bin[pos] === '1';
}`,
  syntaxLines: [6, 8],
  notes: [
    N(1, 'Declares solve, which answers whether bit i of n is a 1.', 'The playground and the tests call solve with the parsed n and i.', 'The input object is destructured so n and i can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Writes n in base 2 as a string of 0s and 1s.', 'Reading a bit is easy once the binary digits are visible as characters.', 'toString(2) produces the binary digits, most significant first, with no leading zeros.', 'Repeated division by 2 gives the same digits; toString(2) is shorter to write.', 'Printing or debugging the binary form of a number.'),
    N(3, 'Finds where bit i sits inside that string.', 'Bit 0 is the last character, bit 1 the one before it, and so on from the right.', 'The index of the last character is length − 1; moving i places left subtracts i.', 'Reversing the string first would let index i be used directly, but costs another copy.', 'Converting a right-to-left position into a string index.'),
    N(4, 'Checks whether bit i lies to the left of the written digits.', 'toString(2) drops leading zeros, so a position past the front of the string is a 0 bit.', 'A negative index means i is at least the length of the binary text.', 'Padding the string with zeros to 32 characters also works but wastes work.', 'Guarding a string index before reading it.'),
    N(5, 'Answers false because that bit is a leading zero.', 'Every bit above the highest 1 is 0 by definition.', 'An early return skips the character lookup.', 'Reading bin[pos] with a negative pos would give undefined, which is not a clear answer.', 'Handling positions outside the written digits.'),
    N(7, 'Answers whether the character at that spot is a 1.', 'That character is exactly bit i of n.', 'A string comparison turns the character into true or false.', 'Number(bin[pos]) === 1 is the same test written another way.', 'Reading one flag out of a binary string.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'toString(2) writes every one of the about log2 n binary digits, and the string itself takes that much memory.' },
  run({ n, i }, t) {
    const bin = n.toString(2);
    t.emit('binary', 2, `${S(n)} written in base 2 is "${bin}" (${S(bin.length)} digits).`, bitsPic(ITH_W, [{ label: 'n', value: n }], 0), [['n', n], ['i', i], ['bin', bin]]);
    const pos = bin.length - 1 - i;
    t.emit('index', 3, `Bit ${S(i)} is ${S(i)} places left of the last character: index ${S(bin.length)} − 1 − ${S(i)} = ${S(pos)}.`, bitsPic(ITH_W, [{ label: 'n', value: n }], 0), [['bin', bin], ['pos', pos]]);
    t.emit('front?', 4, pos < 0 ? `pos = ${S(pos)} is before the start of the string: bit ${S(i)} is a leading zero.` : `pos = ${S(pos)} is inside the string, so read the character there.`, bitsPic(ITH_W, [{ label: 'n', value: n }], 0), [['pos', pos]]);
    if (pos < 0) {
      t.emit('return', 5, `Return false: ${S(n)} has no 1 at bit ${S(i)} or anywhere above its top digit.`, bitsPic(ITH_W, [{ label: 'n', value: n }], 0), [['answer', false]]);
      return false;
    }
    const ans = bin[pos] === '1';
    t.emit('return', 7, `The character at index ${S(pos)} is "${bin[pos] ?? ''}", so bit ${S(i)} is ${ans ? 'set' : 'not set'}: return ${yesNo(ans)}.`, bitsPic(ITH_W, [{ label: 'n', value: n }], 0), [['answer', ans]]);
    return ans;
  },
};

export const checkIthBit: AlgorithmDef<IthIn, boolean> = {
  id: 'check-ith-bit',
  title: 'Check if the i-th bit is set',
  source: credit(730, 'Check if the i-th bit is Set or Not', 240, 'check-if-the-i-th-bit-is-set-or-not'),
  family: 'bits',
  catalogueIds: ['t0730'],
  fields: [
    { name: 'n', label: 'n', hint: 'A whole number from 1 to 1,023.' },
    { name: 'i', label: 'i', hint: 'Which bit, counted from 0 at the right end: 0 to 15.' },
  ],
  limits: '1 ≤ n ≤ 1,023 and 0 ≤ i ≤ 15 (the original allows n up to 10⁹ and i up to 31; smaller values keep the bit picture readable).',
  parse: (raw) => twoInts(raw, 'n', 1, 1023, 'i', 0, 15),
  optimalName: 'Mask with 1 << i and AND',
  approaches: [ithBrute],
  listing: `function solve({ n, i }) {
  const mask = 1 << i;
  return (n & mask) !== 0;
}`,
  syntaxLines: [4],
  notes: [
    N(1, 'Declares solve, which answers whether bit i of n is a 1.', 'The playground and the tests call solve with the parsed n and i.', 'The input object is destructured so n and i can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Builds a mask whose only 1 is at bit i.', 'ANDing with a one-bit mask keeps that bit of n and clears every other bit.', '1 << i shifts the single 1 bit of the number 1 left by i places, which equals 2 to the power i.', 'Shifting n right by i and testing the last bit, (n >> i) & 1, is an equally good alternative.', 'Feature flags, permission bits and bitmask subsets all use 1 << i masks.'),
    N(3, 'ANDs n with the mask and checks whether anything survived.', 'Only bit i can survive the AND, so the result is non-zero exactly when bit i of n is 1.', 'The AND works bit by bit: a result bit is 1 only where both inputs have a 1.', 'Comparing with !== 0 instead of === 1 matters: the surviving value is 2^i, not 1.', 'Testing one flag inside a packed set of flags.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One shift and one AND on a single machine word, whatever the values of n and i.' },
  run({ n, i }, t) {
    const mask = 1 << i;
    t.emit('mask', 2, `1 << ${S(i)} puts a single 1 at bit ${S(i)}: mask = ${S(mask)}.`, bitsPic(ITH_W, [{ label: 'n', value: n }, { label: 'mask', value: mask }], 1), [['n', n], ['i', i], ['mask', mask]]);
    const and = n & mask;
    const ans = and !== 0;
    t.emit('and', 3, `n & mask = ${S(and)}. ${ans ? `Bit ${S(i)} survived, so it is set: return true.` : `Nothing survived, so bit ${S(i)} is 0: return false.`}`, bitsPic(ITH_W, [{ label: 'n', value: n }, { label: 'mask', value: mask }, { label: 'n & mask', value: and }], 2), [['n & mask', and], ['answer', ans]]);
    return ans;
  },
  oracle: ({ n, i }) => Math.floor(n / 2 ** i) % 2 === 1,
  format: yesNo,
  teaching: {
    statement: 'Given a positive whole number n and a position i, say whether the bit at position i of n is 1. Positions count from 0 at the least significant (rightmost) bit.',
    inputFormat: 'Two whole numbers: n, and the bit position i (0-based from the right).',
    outputFormat: 'true if bit i of n is 1, otherwise false.',
    intuition: 'A number in binary is a row of switches. To look at one switch, cover every other switch with a mask that has a single 1 at that position.',
    bruteForce: 'Write n as a binary string and read the character i places from the right end, treating positions beyond the string as 0. O(log n) time and memory for the string.',
    optimal: 'Build mask = 1 << i and test (n & mask) !== 0. One shift and one AND: O(1).',
    edgeCases: ['i larger than the highest set bit of n: the answer is false.', 'i = 0 asks about the lowest bit, which is the same as asking whether n is odd.', 'n a power of two has exactly one position that answers true.'],
    mistakes: ['Counting i from the left (most significant) end instead of from the right.', 'Writing (n & mask) === 1, which is only right for i = 0 because the surviving value is 2^i.', 'Forgetting that toString(2) drops leading zeros, then reading outside the string.'],
    hints: ['Which number has a 1 only at position i?', 'What does AND do to the bits where the mask is 0?', 'Is the AND result 1, or 2 to the power i, when the bit is set?'],
    interview: 'Give both forms, (n & (1 << i)) !== 0 and ((n >> i) & 1) === 1, and mention that in 32-bit languages 1 << 31 is negative, so compare against 0 rather than using a > 0 test.',
  },
  examples: [
    { name: 'Lowest bit of 5', raw: { n: '5', i: '0' }, why: '5 is 101 in binary, so bit 0 is set.' },
    { name: 'Bit 1 of 10', raw: { n: '10', i: '1' }, why: '10 is 1010; bit 1 is set even though bit 0 is not.' },
    { name: 'A zero bit inside the number', raw: { n: '8', i: '1' }, why: '8 is 1000; bit 1 is a 0 inside the written digits.' },
    { name: 'Above the top bit', raw: { n: '5', i: '4' }, why: 'Bit 4 is past the highest 1 of 5, so it is a leading zero.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 2 ** randInt(rand, 0, 9) : randInt(rand, 1, 1023);
    const i = rand() < 0.8 ? randInt(rand, 0, 10) : randInt(rand, 11, 15);
    return { n: S(n), i: S(i) };
  },
};

// ───────────────────────────── 241 · Check if a number is odd ─────────────────────────────

interface OneIn {
  readonly n: number;
}

function oneInt(lo: number, hi: number, hint: string) {
  return {
    fields: [{ name: 'n', label: 'n', hint }],
    parse(raw: Readonly<Record<string, string>>): Parsed<OneIn> {
      const n = intValue(raw['n'], 'n', lo, hi);
      return n.ok ? { ok: true, input: { n: n.input } } : n;
    },
  };
}

const ODD_W = 14;

const oddBrute: Approach<OneIn, boolean> = {
  key: 'brute',
  name: 'Remainder after dividing by 2',
  idea: 'An odd number leaves remainder 1 when divided by 2, so test n % 2. This is already constant time; the bit version is not faster in big-O terms, it just reads the answer straight from the lowest bit instead of asking for a division.',
  listing: `function solve({ n }) {
  return n % 2 === 1;
}`,
  syntaxLines: [3],
  notes: [
    N(1, 'Declares solve, which answers whether n is odd.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Returns whether dividing n by 2 leaves remainder 1.', 'Odd numbers are exactly the ones that do not split evenly into pairs.', 'The % operator gives the remainder of the division; it is 0 for even n and 1 for odd n.', 'For negative n, % gives −1 in JavaScript, so n % 2 !== 0 is the safer general test; here n is never negative.', 'Alternating row colours, splitting work into two groups, parity checks.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One remainder operation on a single number, no loop and no extra memory.' },
  run({ n }, t) {
    const r = n % 2;
    const ans = r === 1;
    t.emit('mod', 2, `${S(n)} % 2 = ${S(r)}, so ${S(n)} is ${ans ? 'odd: return true' : 'even: return false'}.`, bitsPic(ODD_W, [{ label: 'n', value: n }], 0), [['n', n], ['n % 2', r], ['answer', ans]]);
    return ans;
  },
};

export const checkOddBit: AlgorithmDef<OneIn, boolean> = {
  id: 'check-odd-bit',
  title: 'Check if a number is odd',
  source: credit(717, 'Check if a Number is Odd or Not', 241, 'check-if-a-number-is-odd-or-not'),
  family: 'bits',
  catalogueIds: ['t0717'],
  ...oneInt(0, 10000, 'A whole number from 0 to 10,000.'),
  limits: '0 ≤ n ≤ 10,000 (the same range as the original).',
  optimalName: 'Look at the lowest bit with n & 1',
  approaches: [oddBrute],
  listing: `function solve({ n }) {
  return (n & 1) === 1;
}`,
  syntaxLines: [3],
  notes: [
    N(1, 'Declares solve, which answers whether n is odd.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Keeps only the lowest bit of n and checks whether it is 1.', 'Every bit except bit 0 stands for an even amount (2, 4, 8…), so bit 0 alone decides odd or even.', 'n & 1 ANDs n with a mask that has a single 1 at bit 0, clearing every other bit.', 'Same O(1) cost as n % 2; it avoids a division and also works for negative numbers in two’s complement.', 'Hash-table sizing, parity bits, and alternating behaviour in tight loops.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One AND with the constant 1 on a single word: no loop and no extra memory.' },
  run({ n }, t) {
    const low = n & 1;
    const ans = low === 1;
    t.emit('and', 2, `n & 1 = ${S(low)}: the lowest bit of ${S(n)} is ${S(low)}, so it is ${ans ? 'odd: return true' : 'even: return false'}.`, bitsPic(ODD_W, [{ label: 'n', value: n }, { label: '1', value: 1 }, { label: 'n & 1', value: low }], 2), [['n', n], ['n & 1', low], ['answer', ans]]);
    return ans;
  },
  oracle: ({ n }) => [1, 3, 5, 7, 9].includes(Number(S(n).slice(-1))),
  format: yesNo,
  teaching: {
    statement: 'Given a whole number n, say whether it is odd.',
    inputFormat: 'One whole number n from 0 to 10,000.',
    outputFormat: 'true if n is odd, otherwise false.',
    intuition: 'In binary every place value except the last is a multiple of 2. Only the units bit can make a number odd.',
    bruteForce: 'Check whether n % 2 equals 1. It is already O(1); this problem is about learning the bit view, not about a speed-up.',
    optimal: 'Check whether n & 1 equals 1: read the lowest bit directly. Also O(1), with no division.',
    edgeCases: ['n = 0 is even, so the answer is false.', 'n = 1 is the smallest odd number.', 'Large even numbers such as 10,000 still have bit 0 equal to 0.'],
    mistakes: ['Writing n & 1 === 1 without brackets: === binds tighter than &, so it computes n & true.', 'Using n % 2 === 1 for negative numbers in JavaScript, where -3 % 2 is -1.', 'Thinking the bit version is asymptotically faster; both are constant time.'],
    hints: ['Which binary place values are odd numbers?', 'What mask keeps only bit 0?'],
    interview: 'Say plainly that both checks are O(1); the bit form is preferred because it is sign-safe in two’s complement and avoids a division, and compilers often turn % 2 into the same instruction anyway.',
  },
  examples: [
    { name: 'An odd number', raw: { n: '7' }, why: '7 is 111 in binary: its lowest bit is 1.' },
    { name: 'An even number', raw: { n: '10' }, why: '10 is 1010 in binary: its lowest bit is 0.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input; zero is even.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.1 ? randInt(rand, 0, 2) : randInt(rand, 0, 10000)) };
  },
};

// ───────────────────────────── 242 · Check if a number is a power of 2 ─────────────────────────────

const POW_W = 16;

const powBrute: Approach<OneIn, boolean> = {
  key: 'brute',
  name: 'Keep halving while the number is even',
  idea: 'A power of two is 1 doubled some number of times, so halve n while it is even and see whether 1 is what is left. It needs a loop of about log2 n passes; the bit trick answers in one step.',
  listing: `function solve({ n }) {
  if (n <= 0) {
    return false;
  }
  while (n % 2 === 0) {
    n = n / 2;
  }
  return n === 1;
}`,
  syntaxLines: [4, 7, 9],
  notes: [
    N(1, 'Declares solve, which answers whether n is a power of two.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Rejects zero and negative numbers first.', 'Every power of two (1, 2, 4, 8…) is positive, and 0 would make the halving loop run forever.', 'A single comparison against 0.', 'Letting the loop handle it is not possible: 0 % 2 is 0 and 0 / 2 is 0 again, forever.', 'Guarding a loop against inputs that never shrink.'),
    N(3, 'Answers false for n ≤ 0.', 'No power of two is zero or negative.', 'An early return skips the loop.', 'Checking this at the end instead would need the loop to be safe for 0, which it is not.', 'Rejecting impossible inputs before the main work.'),
    N(5, 'Keeps going while n is still even.', 'An even number can be halved and still be a whole number; an odd one cannot.', 'n % 2 === 0 tests evenness before every pass.', 'Checking n > 1 instead would keep halving odd numbers into fractions.', 'Stripping factors of 2 (or of any base) from a number.'),
    N(6, 'Halves n, removing one factor of 2.', 'Each halving removes one factor of 2; a power of two is nothing but factors of 2.', 'Plain division; n is even here, so the result is a whole number.', 'n >> 1 does the same for positive numbers, but this approach deliberately uses arithmetic only.', 'Finding the largest odd divisor of a number.'),
    N(8, 'Answers whether only 1 is left.', 'If n was 2^k, removing all its factors of 2 leaves exactly 1; anything else left means another factor existed.', 'A strict comparison with 1.', 'Counting the halvings would give k, but the question only needs yes or no.', 'Recognising pure powers of a base.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each pass halves n, so there are at most about log2 n passes, with only n itself as state.' },
  run({ n }, t) {
    t.emit('sign?', 2, n <= 0 ? `n = ${S(n)} is not positive, and no power of two is.` : `n = ${S(n)} is positive, so start halving.`, bitsPic(POW_W, [{ label: 'n', value: n }], 0), [['n', n]]);
    if (n <= 0) {
      t.emit('return', 3, `Return false: ${S(n)} cannot be 2 raised to any whole power.`, bitsPic(POW_W, [{ label: 'n', value: n }], 0), [['answer', false]]);
      return false;
    }
    let m = n;
    for (;;) {
      const even = m % 2 === 0;
      t.emit('even?', 5, even ? `n = ${S(m)} is even, so it can be halved.` : `n = ${S(m)} is odd, so stop halving.`, bitsPic(POW_W, [{ label: 'n', value: m }], 0), [['n', m]]);
      if (!even) break;
      m = m / 2;
      t.emit('halve', 6, `Halve it: n is now ${S(m)}.`, bitsPic(POW_W, [{ label: 'n', value: m }], 0), [['n', m]]);
    }
    const ans = m === 1;
    t.emit('return', 8, ans ? `Only 1 is left, so ${S(n)} was made of 2s alone: return true.` : `${S(m)} is left, an odd factor bigger than 1: return false.`, bitsPic(POW_W, [{ label: 'n', value: m }], 0), [['n', m], ['answer', ans]]);
    return ans;
  },
};

export const powerOfTwo: AlgorithmDef<OneIn, boolean> = {
  id: 'power-of-two',
  title: 'Check if a number is a power of 2',
  source: credit(289, 'Check if a Number is Power of 2 or Not', 242, 'check-if-a-number-is-power-of-2-or-not'),
  family: 'bits',
  catalogueIds: ['t0289'],
  ...oneInt(-1024, 4096, 'A whole number from -1,024 to 4,096.'),
  limits: '-1,024 ≤ n ≤ 4,096 (the original allows any 32-bit integer, negatives included).',
  optimalName: 'Clear the lowest set bit with n & (n − 1)',
  approaches: [powBrute],
  listing: `function solve({ n }) {
  if (n <= 0) {
    return false;
  }
  return (n & (n - 1)) === 0;
}`,
  syntaxLines: [4, 6],
  notes: [
    N(1, 'Declares solve, which answers whether n is a power of two.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small yes/no question about one number.'),
    N(2, 'Rejects zero and negative numbers first.', 'Powers of two are positive; and 0 & (0 − 1) is 0, which would wrongly pass the test below.', 'A single comparison against 0.', 'Writing n > 0 && … on one line is the same check; the separate if makes the reason visible.', 'Excluding a value that fools a bit trick.'),
    N(3, 'Answers false for n ≤ 0.', 'No power of two is zero or negative.', 'An early return before the bit test.', 'Without it, n = 0 and the most negative 32-bit number would both be reported as powers of two.', 'Domain checks before a closed formula.'),
    N(5, 'Clears the lowest 1 bit of n and checks whether anything is left.', 'A power of two has exactly one 1 bit; removing it leaves 0. Any other positive number keeps at least one 1.', 'Subtracting 1 turns the lowest 1 into 0 and the 0s below it into 1s, so ANDing with n wipes that lowest 1 and nothing else.', 'Counting set bits and checking for exactly one also works, but needs a loop.', 'Allocator sizes, ring-buffer capacities and hash-table sizes are often checked this way.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One subtraction and one AND on a single word, with no loop or recursion, as the original requires.' },
  run({ n }, t) {
    t.emit('sign?', 2, n <= 0 ? `n = ${S(n)} is not positive, and no power of two is.` : `n = ${S(n)} is positive, so the bit test applies.`, bitsPic(POW_W, [{ label: 'n', value: n }], 0), [['n', n]]);
    if (n <= 0) {
      t.emit('return', 3, `Return false: ${S(n)} cannot be 2 raised to any whole power.`, bitsPic(POW_W, [{ label: 'n', value: n }], 0), [['answer', false]]);
      return false;
    }
    const and = n & (n - 1);
    const ans = and === 0;
    t.emit('and', 5, `n & (n − 1) = ${S(n)} & ${S(n - 1)} = ${S(and)}. ${ans ? 'Nothing is left, so n had a single 1 bit: return true.' : 'Some bits are left, so n had more than one 1 bit: return false.'}`, bitsPic(POW_W, [{ label: 'n', value: n }, { label: 'n − 1', value: n - 1 }, { label: 'n & (n − 1)', value: and }], 2), [['n', n], ['n & (n - 1)', and], ['answer', ans]]);
    return ans;
  },
  oracle({ n }) {
    // Compare against the list of powers of two up to the limit.
    for (let p = 1; p <= 4096; p *= 2) if (p === n) return true;
    return false;
  },
  format: yesNo,
  teaching: {
    statement: 'Given a whole number n, which may be zero or negative, say whether n equals 2 raised to some whole power (1, 2, 4, 8, …).',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'true if n is a power of two, otherwise false.',
    intuition: 'In binary a power of two is a single 1 followed by zeros. Subtracting 1 flips that 1 and every 0 below it, so the two numbers share no 1 bits.',
    bruteForce: 'Reject n ≤ 0, then halve n while it is even and check that 1 is left. O(log n) passes.',
    optimal: 'Reject n ≤ 0, then return (n & (n − 1)) === 0. One step, no loop.',
    edgeCases: ['n = 1 is 2^0, a power of two.', 'n = 0 is not a power of two, yet 0 & −1 is 0, so it needs its own check.', 'Negative numbers such as −8 are never powers of two.'],
    mistakes: ['Forgetting the n > 0 check and reporting 0 as a power of two.', 'Writing n & n − 1 === 0 without brackets, which parses as n & ((n − 1) === 0).', 'Using floating-point logarithms, which can round 2^k to a value just below k.'],
    hints: ['Write 8 and 7 in binary, one above the other.', 'How many 1 bits does a power of two have?', 'What does 0 & (0 − 1) give?'],
    interview: 'Explain why n & (n − 1) clears the lowest set bit, then mention the same trick counts set bits and that n & −n isolates the lowest set bit.',
  },
  examples: [
    { name: 'A power of two', raw: { n: '16' }, why: '16 is 10000 in binary: one 1 bit.' },
    { name: 'Not a power of two', raw: { n: '12' }, why: '12 is 1100: two 1 bits, and halving leaves 3.' },
    { name: 'One', raw: { n: '1' }, why: '1 is 2^0; the halving loop does not run at all.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The trick alone would say true; the sign check stops it.' },
    { name: 'A negative number', raw: { n: '-8' }, why: 'Negative numbers are never powers of two.' },
  ],
  generate(rand) {
    const pick = rand();
    if (pick < 0.35) return { n: S(2 ** randInt(rand, 0, 12)) };
    if (pick < 0.5) return { n: S(randInt(rand, -1024, 0)) };
    return { n: S(randInt(rand, 1, 4096)) };
  },
};

// ───────────────────────────── 243 · Count the set bits ─────────────────────────────

const CNT_W = 16;

const countBitsBrute: Approach<OneIn, number> = {
  key: 'brute',
  name: 'Read every binary digit by dividing by 2',
  idea: 'Take the last binary digit with n % 2, add it to the count, and drop it by halving, until n is 0. It visits every bit, zeros included, so it takes about log2 n passes even when only one bit is set.',
  listing: `function solve({ n }) {
  let count = 0;
  while (n > 0) {
    count += n % 2;
    n = Math.floor(n / 2);
  }
  return count;
}`,
  syntaxLines: [6, 8],
  notes: [
    N(1, 'Declares solve, which counts the 1 bits of n.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a single number.'),
    N(2, 'Starts the count of 1 bits at zero.', 'No binary digit has been read yet.', 'A let, because it grows inside the loop.', 'Starting at n % 2 and skipping one pass only makes the loop harder to read.', 'Any counter that grows inside a loop.'),
    N(3, 'Keeps going while n still has binary digits left.', 'Each pass removes one binary digit; when n is 0 every digit has been read.', 'The test runs before every pass, so n = 0 skips the loop and the answer is 0.', 'A fixed 32-pass loop also works but wastes passes on small numbers.', 'Walking the binary digits of a number from right to left.'),
    N(4, 'Adds the last binary digit to the count.', 'The remainder after dividing by 2 is exactly the lowest bit: 1 adds one, 0 adds nothing.', 'n % 2 is 0 or 1, so it can be added directly without an if.', 'Writing if (n % 2 === 1) count++ is the same with a branch.', 'Summing digits of a number in any base.'),
    N(5, 'Drops the last binary digit.', 'That digit has been counted; the rest of the number is what is left to read.', 'Halving and rounding down shifts every bit one place to the right.', 'n >> 1 does the same; this approach deliberately sticks to arithmetic.', 'Base conversion by repeated division.'),
    N(7, 'Returns how many 1 digits were seen.', 'The loop has read every binary digit of n.', 'Plain return of the counter.', 'Nothing else needs computing.', 'The end of a counting loop.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'One pass per binary digit, about log2 n passes, with only n and the count as state.' },
  run({ n }, t) {
    let m = n;
    let count = 0;
    t.emit('init', 2, 'count = 0: no binary digit has been read yet.', bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
    for (;;) {
      t.emit('check', 3, m > 0 ? `n = ${S(m)} is above 0: there are digits left to read.` : 'n has reached 0: every binary digit has been read.', bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
      if (m <= 0) break;
      const r = m % 2;
      count += r;
      t.emit('add', 4, `The last binary digit is ${S(r)}, so count becomes ${S(count)}.`, bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['n % 2', r], ['count', count]]);
      m = Math.floor(m / 2);
      t.emit('halve', 5, `Halve and round down: n is now ${S(m)}.`, bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
    }
    t.emit('return', 7, `Return ${S(count)}: ${S(n)} has ${S(count)} bits set.`, bitsPic(CNT_W, [{ label: 'n', value: n }], 0), [['answer', count]]);
    return count;
  },
};

export const countSetBits: AlgorithmDef<OneIn, number> = {
  id: 'count-set-bits',
  title: 'Count the set bits of a number',
  source: credit(14, 'Count the Number of Set Bits', 243, 'count-the-number-of-set-bits'),
  family: 'bits',
  catalogueIds: ['t0014'],
  ...oneInt(0, 65535, 'A whole number from 0 to 65,535.'),
  limits: '0 ≤ n ≤ 65,535 (the original allows up to 10⁹; 16 bits keep the picture readable).',
  optimalName: 'Clear the lowest set bit until nothing is left',
  approaches: [countBitsBrute],
  listing: `function solve({ n }) {
  let count = 0;
  while (n !== 0) {
    n = n & (n - 1);
    count++;
  }
  return count;
}`,
  syntaxLines: [6, 8],
  notes: [
    N(1, 'Declares solve, which counts the 1 bits of n.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a single number.'),
    N(2, 'Starts the count of 1 bits at zero.', 'No bit has been removed yet.', 'A let, because it grows inside the loop.', 'The count is the number of loop passes, so it must start at zero.', 'Any counter that grows inside a loop.'),
    N(3, 'Keeps going while n still has a 1 bit.', 'Each pass removes exactly one 1 bit, so the loop runs once per set bit.', 'n !== 0 means at least one bit is still 1; n = 0 skips the loop and the answer is 0.', 'n > 0 would also do here, but !== 0 stays correct for negative 32-bit values.', 'Loops that consume one item from a set stored as bits.'),
    N(4, 'Clears the lowest 1 bit of n.', 'n − 1 flips the lowest 1 and the 0s below it, so ANDing with n removes that 1 and keeps every bit above it.', 'One subtraction and one AND per pass.', 'Shifting right one place per pass also works but takes a pass for every 0 bit too.', 'Iterating over the members of a bitmask subset.'),
    N(5, 'Counts the bit that was just cleared.', 'One pass clears exactly one set bit.', 'count++ adds one.', 'Counting before or after the clear gives the same total.', 'Counting loop passes.'),
    N(7, 'Returns how many bits were cleared.', 'Every set bit was cleared once, so the pass count is the answer.', 'Plain return of the counter.', 'Nothing else needs computing.', 'The end of a counting loop.'),
  ],
  complexity: { time: 'O(k)', space: 'O(1)', reason: 'The loop runs once per set bit k (at most log2 n + 1), with only n and the count as state.' },
  run({ n }, t) {
    let m = n;
    let count = 0;
    t.emit('init', 2, 'count = 0: no set bit has been cleared yet.', bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
    for (;;) {
      t.emit('check', 3, m !== 0 ? `n = ${S(m)} is not 0: it still has a 1 bit.` : 'n is 0: every set bit has been cleared.', bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
      if (m === 0) break;
      const before = m;
      m = m & (m - 1);
      t.emit('clear', 4, `${S(before)} & ${S(before - 1)} = ${S(m)}: the lowest 1 bit is gone.`, bitsPic(CNT_W, [{ label: 'n', value: before }, { label: 'n − 1', value: before - 1 }, { label: 'n & (n − 1)', value: m }], 2), [['n', m], ['count', count]]);
      count++;
      t.emit('count', 5, `count is now ${S(count)}.`, bitsPic(CNT_W, [{ label: 'n', value: m }], 0), [['n', m], ['count', count]]);
    }
    t.emit('return', 7, `Return ${S(count)}: ${S(n)} has ${S(count)} bits set.`, bitsPic(CNT_W, [{ label: 'n', value: n }], 0), [['answer', count]]);
    return count;
  },
  oracle: ({ n }) => n.toString(2).split('').filter((c) => c === '1').length,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), count how many bits are 1 in its binary form.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The number of 1 bits in n.',
    intuition: 'n & (n − 1) removes exactly the lowest 1 bit. Repeat until n is 0 and count the repeats: the loop only stops at bits that are actually set.',
    bruteForce: 'Read the binary digits one at a time with n % 2 and halving. O(log n): one pass per digit, zeros included.',
    optimal: 'Repeatedly clear the lowest set bit with n = n & (n − 1), counting passes. O(k) where k is the number of set bits.',
    edgeCases: ['n = 0 has no set bits: both loops are skipped and the answer is 0.', 'A power of two has exactly one set bit: the fast loop runs once.', 'All ones, such as 65,535, is the worst case for both methods.'],
    mistakes: ['Using n > 0 with signed 32-bit negatives, which ends the loop too early.', 'Claiming the clearing loop is always much faster: when almost every bit is 1, both loops do about the same work.', 'Counting with toString(2) and a regex in an interview where bit operations were asked for.'],
    hints: ['What does n & (n − 1) do to the binary form of n?', 'How many times can you do that before n reaches 0?'],
    interview: 'Show both loops and say when each wins: the halving loop costs the bit length, the n & (n − 1) loop costs the number of set bits. Mention built-in popcount and lookup tables for very hot code.',
  },
  examples: [
    { name: 'Three set bits', raw: { n: '13' }, why: '13 is 1101: the halving loop runs 4 times, the clearing loop 3 times.' },
    { name: 'A power of two', raw: { n: '64' }, why: 'One set bit, but six zero bits below it for the halving loop to read.' },
    { name: 'Zero', raw: { n: '0' }, why: 'Nothing is set; both loops are skipped.' },
    { name: 'All sixteen bits', raw: { n: '65535' }, why: 'The largest input: every bit is 1.' },
  ],
  generate(rand) {
    const pick = rand();
    if (pick < 0.1) return { n: '0' };
    if (pick < 0.25) return { n: S(2 ** randInt(rand, 0, 15)) };
    if (pick < 0.35) return { n: S(2 ** randInt(rand, 1, 16) - 1) };
    return { n: S(randInt(rand, 1, 65535)) };
  },
};

// ───────────────────────────── 244 · Set the rightmost unset bit ─────────────────────────────

const SET_W = 12;

const setBitBrute: Approach<OneIn, number> = {
  key: 'brute',
  name: 'Scan the binary string from the right',
  idea: 'Write n in binary, walk from the last character leftwards to the first 0, and add the place value of that position. If every written digit is 1, the first 0 is the one just above the top digit. It builds a string and scans up to every digit.',
  listing: `function solve({ n }) {
  const bin = n.toString(2);
  for (let k = bin.length - 1; k >= 0; k--) {
    if (bin[k] === '0') {
      return n + 2 ** (bin.length - 1 - k);
    }
  }
  return n + 2 ** bin.length;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which turns the lowest 0 bit of n into a 1.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a single number.'),
    N(2, 'Writes n in base 2 as a string of 0s and 1s.', 'The lowest 0 bit is easy to find once the digits are visible as characters.', 'toString(2) gives the binary digits, most significant first, with no leading zeros.', 'Repeated division by 2 finds the same digits without building a string.', 'Printing or debugging the binary form of a number.'),
    N(3, 'Walks the characters from the right end towards the left.', 'The rightmost unset bit is the first 0 met when reading from the lowest bit upwards.', 'k starts at the last index and goes down by one each pass.', 'Reversing the string and walking forwards is the same scan with an extra copy.', 'Searching from the end of a sequence for the first match.'),
    N(4, 'Checks whether this binary digit is a 0.', 'The first 0 found from the right is the bit to set.', 'A character comparison with the text "0".', 'Comparing Number(bin[k]) === 0 is the same test with a conversion.', 'Finding the first free slot in a row of flags.'),
    N(5, 'Adds the place value of that 0 bit to n.', 'Turning one 0 bit into 1 increases the number by exactly that bit’s value, 2 to the power of its position.', 'The position from the right is length − 1 − k; 2 ** position is its value.', 'Building a new binary string and parsing it back works but is longer.', 'Setting one bit using arithmetic only.'),
    N(8, 'Handles a number whose written digits are all 1.', 'Then the lowest 0 is the leading zero just above the top digit, at position bin.length.', 'Adding 2 ** length sets that bit: 7 (111) becomes 15 (1111).', 'Returning n unchanged is another possible rule; this follows n | (n + 1), which also sets the next bit up.', 'Growing a mask by one more bit.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'The binary string has about log2 n characters; it is built once and scanned at most once.' },
  run({ n }, t) {
    const bin = n.toString(2);
    t.emit('binary', 2, `${S(n)} written in base 2 is "${bin}".`, bitsPic(SET_W, [{ label: 'n', value: n }], 0), [['n', n], ['bin', bin]]);
    for (let k = bin.length - 1; k >= 0; k--) {
      const pos = bin.length - 1 - k;
      t.emit('visit', 3, `Look at index ${S(k)}, which is bit ${S(pos)} from the right.`, bitsPic(SET_W, [{ label: 'n', value: n }], 0), [['k', k], ['bit', pos]]);
      const zero = bin[k] === '0';
      t.emit('zero?', 4, zero ? `Bit ${S(pos)} is 0: this is the rightmost unset bit.` : `Bit ${S(pos)} is 1, so keep moving left.`, bitsPic(SET_W, [{ label: 'n', value: n }], 0), [['k', k], ['digit', bin[k] ?? '']]);
      if (zero) {
        const ans = n + 2 ** pos;
        t.emit('return', 5, `Add 2^${S(pos)} = ${S(2 ** pos)}: ${S(n)} becomes ${S(ans)}.`, bitsPic(SET_W, [{ label: 'n', value: n }, { label: 'answer', value: ans }], 1), [['answer', ans]]);
        return ans;
      }
    }
    const ans = n + 2 ** bin.length;
    t.emit('return', 8, `Every written digit is 1, so set the leading zero at bit ${S(bin.length)}: ${S(n)} + ${S(2 ** bin.length)} = ${S(ans)}.`, bitsPic(SET_W, [{ label: 'n', value: n }, { label: 'answer', value: ans }], 1), [['answer', ans]]);
    return ans;
  },
};

export const setRightmostUnsetBit: AlgorithmDef<OneIn, number> = {
  id: 'set-rightmost-unset-bit',
  title: 'Set the rightmost unset bit',
  source: credit(1382, 'Set the Rightmost Unset Bit', 244, 'set-the-rightmost-unset-bit'),
  family: 'bits',
  catalogueIds: ['t1382'],
  ...oneInt(1, 1023, 'A whole number from 1 to 1,023.'),
  limits: '1 ≤ n ≤ 1,023 (the original allows up to 10⁹; ten bits keep the picture readable).',
  optimalName: 'OR n with n + 1',
  approaches: [setBitBrute],
  listing: `function solve({ n }) {
  const next = n + 1;
  return n | next;
}`,
  syntaxLines: [4],
  notes: [
    N(1, 'Declares solve, which turns the lowest 0 bit of n into a 1.', 'The playground and the tests call solve with the parsed number.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a single number.'),
    N(2, 'Adds 1 to n and keeps the result.', 'Adding 1 turns the trailing 1s of n into 0s and the lowest 0 bit into a 1: exactly the bit we want appears in n + 1.', 'Ordinary addition; the carry runs through the trailing 1s and stops at the first 0.', 'Searching for the 0 bit with a loop finds the same position one bit at a time.', 'Many bit tricks start from n + 1 or n − 1 because the carry or borrow marks the lowest bits.'),
    N(3, 'ORs n with n + 1 and returns it.', 'n + 1 has the new 1 bit; n still has the trailing 1s that the carry cleared. OR keeps every 1 from both.', 'OR works bit by bit: a result bit is 1 where either input has a 1.', 'n + (lowest unset bit) gives the same number, but finding that bit needs ~n & (n + 1) first.', 'Filling the lowest free slot in a bitmask allocator.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One addition and one OR on a single word, whatever the value of n.' },
  run({ n }, t) {
    const next = n + 1;
    t.emit('plus1', 2, `n + 1 = ${S(next)}: the carry clears the trailing 1s of ${S(n)} and sets its lowest 0 bit.`, bitsPic(SET_W, [{ label: 'n', value: n }, { label: 'n + 1', value: next }], 1), [['n', n], ['next', next]]);
    const ans = n | next;
    t.emit('or', 3, `n | (n + 1) = ${S(n)} | ${S(next)} = ${S(ans)}: n with its rightmost 0 bit turned on.`, bitsPic(SET_W, [{ label: 'n', value: n }, { label: 'n + 1', value: next }, { label: 'n | (n + 1)', value: ans }], 2), [['answer', ans]]);
    return ans;
  },
  oracle({ n }) {
    // Try bit positions from the lowest up and add the first one that is 0.
    for (let b = 0; ; b++) if (Math.floor(n / 2 ** b) % 2 === 0) return n + 2 ** b;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a positive whole number n, find the number you get by changing the lowest 0 bit of n (the first 0 when reading from the right) into a 1.',
    inputFormat: 'One positive whole number n.',
    outputFormat: 'n with its rightmost 0 bit set to 1.',
    intuition: 'Adding 1 to a binary number carries through the trailing 1s and lands on the first 0. That landing spot is the bit to set; OR puts back the 1s the carry cleared.',
    bruteForce: 'Write n in binary, scan from the right for the first 0 and add its place value. O(log n) time and memory.',
    optimal: 'Return n | (n + 1). Two operations, O(1).',
    edgeCases: ['n even: the lowest bit itself is 0, so the answer is n + 1.', 'n with all written bits 1 (such as 7): Odyssey sets the next bit up, giving 15. The original page does not state this case; some versions return n unchanged instead.', 'n = 1: binary 1, so the answer is 3.'],
    mistakes: ['Using n & (n + 1), which clears the trailing 1s instead of setting a bit.', 'Scanning from the left end of the binary string, which finds the highest 0, not the lowest.', 'Forgetting that toString(2) has no leading zeros, so a number of all 1s seems to have no 0 at all.'],
    hints: ['What happens to the binary digits of n when you add 1?', 'Which bits does n have that n + 1 does not?'],
    interview: 'State the convention for all-ones inputs before coding, then relate the trick to its relatives: n & (n − 1) clears the lowest set bit, n | (n + 1) sets the lowest unset bit, n & −n isolates the lowest set bit.',
  },
  examples: [
    { name: 'An even number', raw: { n: '10' }, why: '10 is 1010; the lowest 0 is bit 0, so the answer is 11.' },
    { name: 'Trailing 1s first', raw: { n: '13' }, why: '13 is 1101; skip bit 0 and set bit 1 to get 15.' },
    { name: 'All bits already 1', raw: { n: '7' }, why: '7 is 111: the first 0 is just above the top bit, giving 15.' },
    { name: 'A power of two', raw: { n: '8' }, why: '8 is 1000: bit 0 is free, so the answer is 9.' },
  ],
  generate(rand) {
    const pick = rand();
    if (pick < 0.2) return { n: S(2 ** randInt(rand, 1, 10) - 1) };
    return { n: S(randInt(rand, 1, 1023)) };
  },
};

// ───────────────────────────── 245 · Swap two numbers ─────────────────────────────

interface SwapIn {
  readonly a: number;
  readonly b: number;
}

const SWAP_W = 12;

const swapPic = (a: number, b: number, hot: number | null): Viz =>
  bitsPic(SWAP_W, [{ label: 'a', value: a }, { label: 'b', value: b }], hot);

const swapBrute: Approach<SwapIn, number[]> = {
  key: 'brute',
  name: 'Use a temporary variable',
  idea: 'Copy a into a spare variable, move b into a, then move the copy into b. It is just as fast as the XOR version and easier to read; the only cost is one extra variable.',
  listing: `function solve({ a, b }) {
  const temp = a;
  a = b;
  b = temp;
  return [a, b];
}`,
  syntaxLines: [6],
  notes: [
    N(1, 'Declares solve, which swaps the values of a and b.', 'The playground and the tests call solve with the parsed a and b.', 'The input object is destructured into local variables a and b that the body can reassign.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a pair of numbers.'),
    N(2, 'Saves the old value of a in a spare variable.', 'The next line overwrites a, and its old value is still needed for b.', 'A const holds a copy of the number.', 'Skipping the copy loses a for good: a = b; b = a leaves both equal to b.', 'Any update where a value is read after it is overwritten.'),
    N(3, 'Copies the value of b into a.', 'a must end up holding the old b.', 'A plain assignment; the old a is safe in temp.', 'The order matters: moving temp into b first would also work only if temp had saved b instead.', 'Rotating values between slots.'),
    N(4, 'Moves the saved old a into b.', 'b must end up holding the old a, which only temp still has.', 'A plain assignment from the spare variable.', 'This is the step that needs the extra variable; the XOR version replaces it with arithmetic on the bits.', 'Swapping two elements of an array while sorting.'),
    N(5, 'Returns the pair after the swap.', 'The playground shows a and b in their new order.', 'An array of the two values, a first.', 'The original swaps in place through references; returning the pair is the JavaScript equivalent.', 'Functions that report more than one value.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three assignments and one extra variable, whatever the values of a and b.' },
  run({ a, b }, t) {
    const temp = a;
    t.emit('save', 2, `temp = a = ${S(temp)}, so the old a survives the next line.`, bitsPic(SWAP_W, [{ label: 'a', value: a }, { label: 'b', value: b }, { label: 'temp', value: temp }], 2), [['a', a], ['b', b], ['temp', temp]]);
    const x = b;
    t.emit('move', 3, `a = b: a is now ${S(x)}; the old a is still in temp.`, bitsPic(SWAP_W, [{ label: 'a', value: x }, { label: 'b', value: b }, { label: 'temp', value: temp }], 0), [['a', x], ['b', b], ['temp', temp]]);
    const y = temp;
    t.emit('move', 4, `b = temp: b is now ${S(y)}. The two values have changed places.`, bitsPic(SWAP_W, [{ label: 'a', value: x }, { label: 'b', value: y }, { label: 'temp', value: temp }], 1), [['a', x], ['b', y], ['temp', temp]]);
    t.emit('return', 5, `Return [${S(x)}, ${S(y)}]: a and b after the swap.`, swapPic(x, y, null), [['a', x], ['b', y]]);
    return [x, y];
  },
};

export const swapTwoNumbers: AlgorithmDef<SwapIn, number[]> = {
  id: 'swap-two-numbers',
  title: 'Swap two numbers',
  source: credit(805, 'Swap Two Numbers', 245, 'swap-two-numbers'),
  family: 'bits',
  catalogueIds: ['t0805', 't1396'],
  fields: [
    { name: 'a', label: 'a', hint: 'A whole number from -1,000 to 1,000.' },
    { name: 'b', label: 'b', hint: 'A whole number from -1,000 to 1,000.' },
  ],
  limits: '-1,000 ≤ a, b ≤ 1,000 (the original allows up to 10⁹ either way; negative values are drawn as their low 12 bits in two’s complement).',
  parse: (raw) => twoInts(raw, 'a', -1000, 1000, 'b', -1000, 1000),
  optimalName: 'XOR swap without a third variable',
  approaches: [swapBrute],
  listing: `function solve({ a, b }) {
  a = a ^ b;
  b = a ^ b;
  a = a ^ b;
  return [a, b];
}`,
  syntaxLines: [6],
  notes: [
    N(1, 'Declares solve, which swaps the values of a and b.', 'The playground and the tests call solve with the parsed a and b.', 'The input object is destructured into local variables a and b that the body can reassign.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Any small computation on a pair of numbers.'),
    N(2, 'Stores a ^ b in a.', 'a now holds the bits where the two numbers differ; together with either original it can rebuild the other.', 'XOR works bit by bit: a result bit is 1 where exactly one input bit is 1.', 'Storing a + b works the same way but can overflow in fixed-size integers; XOR never overflows.', 'Packing two values into one when memory is truly scarce.'),
    N(3, 'Rebuilds the old a and stores it in b.', 'a now holds (old a ^ old b); XOR with old b cancels the b part (x ^ x = 0), leaving old a.', 'One XOR of the current a and b.', 'With a temporary variable this step is just b = temp.', 'Undoing an XOR by applying the same XOR again, as in simple ciphers and parity recovery.'),
    N(4, 'Rebuilds the old b and stores it in a.', 'a still holds (old a ^ old b) and b now holds old a; their XOR cancels old a, leaving old b.', 'One more XOR of the current a and b.', 'The three lines must run in this order; any other order loses a value.', 'RAID-style parity: any one value can be recovered from the XOR of the others.'),
    N(5, 'Returns the pair after the swap.', 'The playground shows a and b in their new order.', 'An array of the two values, a first.', 'The original swaps in place through references; returning the pair is the JavaScript equivalent.', 'Functions that report more than one value.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three XORs and no extra variable; the temporary-variable version is also O(1) time and O(1) space.' },
  run({ a, b }, t) {
    const oa = a;
    const ob = b;
    let x = a ^ b;
    t.emit('xor', 2, `a = a ^ b = ${S(oa)} ^ ${S(ob)} = ${S(x)}: a now holds the bits where the two numbers differ.`, bitsPic(SWAP_W, [{ label: 'a', value: x }, { label: 'b', value: ob }], 0), [['a', x], ['b', ob]]);
    const y = x ^ ob;
    t.emit('xor', 3, `b = a ^ b = ${S(x)} ^ ${S(ob)} = ${S(y)}: the b part cancels and the old a is back, now in b.`, swapPic(x, y, 1), [['a', x], ['b', y]]);
    x = x ^ y;
    t.emit('xor', 4, `a = a ^ b = ${S(oa ^ ob)} ^ ${S(y)} = ${S(x)}: the old a part cancels, leaving the old b in a.`, swapPic(x, y, 0), [['a', x], ['b', y]]);
    t.emit('return', 5, `Return [${S(x)}, ${S(y)}]: the two values have changed places without a third variable.`, swapPic(x, y, null), [['a', x], ['b', y]]);
    return [x, y];
  },
  oracle: ({ a, b }) => [b, a],
  format: (o) => `a = ${S(o[0])}, b = ${S(o[1])}`,
  teaching: {
    statement: 'Given two whole numbers a and b, exchange their values so that a holds what b held and b holds what a held.',
    inputFormat: 'Two whole numbers a and b.',
    outputFormat: 'The values of a and b after the swap, a first.',
    intuition: 'XOR is its own undo: (x ^ y) ^ y = x. Keep x ^ y in one variable, and either original value lets you rebuild the other one.',
    bruteForce: 'Use a temporary variable: temp = a; a = b; b = temp. O(1) time, one extra variable.',
    optimal: 'Three XORs: a = a ^ b; b = a ^ b; a = a ^ b. Also O(1) time; "better" here only means no third variable, not faster code.',
    edgeCases: ['a equal to b: XOR gives 0 first, then both come back unchanged, which is correct.', 'Negative values: XOR works on the two’s complement bits, so −100 and −200 swap correctly.', 'Zero on one side: x ^ 0 = x, so the swap still works.'],
    mistakes: ['Writing a = b; b = a, which leaves both equal to the old b.', 'Using the XOR swap on two references to the same memory slot (swap(x, x) through pointers): the first line sets it to 0 and the value is lost.', 'Believing the XOR swap is faster; on modern machines the temporary-variable swap is usually as fast or faster and far clearer.'],
    hints: ['What is (a ^ b) ^ b for any a and b?', 'After a = a ^ b, which original value can you rebuild from a and b?', 'Could addition and subtraction do the same job, and what can go wrong with them?'],
    interview: 'Show the temporary-variable swap first, then the XOR swap as the "no extra variable" answer, and say honestly that it is not faster and fails when both names point to the same memory. In JavaScript, [a, b] = [b, a] is the idiomatic swap.',
  },
  examples: [
    { name: 'Two positives', raw: { a: '5', b: '10' }, why: 'The basic case: 5 and 10 change places.' },
    { name: 'Two negatives', raw: { a: '-100', b: '-200' }, why: 'XOR works on two’s complement bits, so negatives swap too.' },
    { name: 'Zero and a number', raw: { a: '0', b: '99' }, why: 'x ^ 0 = x keeps every step simple.' },
    { name: 'Equal values', raw: { a: '7', b: '7' }, why: 'a ^ b is 0, yet both values come back as 7.' },
  ],
  generate(rand) {
    const a = randInt(rand, -1000, 1000);
    const b = rand() < 0.1 ? a : randInt(rand, -1000, 1000);
    return { a: S(a), b: S(b) };
  },
};

// ───────────────────────────── 246 · Minimum bit flips to convert a number ─────────────────────────────

interface FlipIn {
  readonly start: number;
  readonly goal: number;
}

const FLIP_W = 10;

const flipsBrute: Approach<FlipIn, number> = {
  key: 'brute',
  name: 'Compare the binary digits one pair at a time',
  idea: 'Read the last binary digit of both numbers with % 2, count a flip when they differ, then halve both. It walks every bit position up to the longer number, matching bits included.',
  listing: `function solve({ start, goal }) {
  let flips = 0;
  while (start > 0 || goal > 0) {
    if (start % 2 !== goal % 2) {
      flips++;
    }
    start = Math.floor(start / 2);
    goal = Math.floor(goal / 2);
  }
  return flips;
}`,
  syntaxLines: [6, 9, 11],
  notes: [
    N(1, 'Declares solve, which counts the bits that differ between start and goal.', 'Each differing bit needs exactly one flip, and matching bits need none.', 'The input object is destructured into local variables that the loop can shrink.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Comparing two numbers bit by bit.'),
    N(2, 'Starts the flip count at zero.', 'No bit position has been compared yet.', 'A let, because it grows inside the loop.', 'The count must start at zero because the loop adds one per differing bit.', 'Any counter that grows inside a loop.'),
    N(3, 'Keeps going while either number still has binary digits.', 'The shorter number has leading zeros that can still differ from the longer one’s 1s.', 'The loop stops only when both numbers have been halved down to 0.', 'Stopping when either reaches 0 would miss the extra high bits of the longer number.', 'Walking two digit sequences of different lengths together.'),
    N(4, 'Checks whether the current lowest bits differ.', 'A position where start and goal disagree must be flipped once.', 'x % 2 is the lowest bit of x; comparing the two remainders compares the bits.', 'Comparing two binary strings needs them padded to the same length first.', 'Finding mismatches between two equal-length codes.'),
    N(5, 'Counts one flip for this position.', 'This bit of start must change to match goal.', 'flips++ adds one.', 'Adding the absolute difference of the remainders is the same without an if.', 'Counting mismatches.'),
    N(7, 'Drops the lowest bit of start.', 'That position has been compared; the next pass looks at the next bit.', 'Halving and rounding down shifts every bit one place to the right.', 'start >> 1 does the same; this approach deliberately sticks to arithmetic.', 'Base conversion by repeated division.'),
    N(8, 'Drops the lowest bit of goal.', 'Both numbers must move to the next position together.', 'The same halving as for start.', 'Forgetting this line would compare every bit of start against goal’s lowest bit.', 'Moving two cursors in step.'),
    N(10, 'Returns the number of positions that differed.', 'Every bit position of both numbers has been compared.', 'Plain return of the counter.', 'Nothing else needs computing.', 'The end of a counting loop.'),
  ],
  complexity: { time: 'O(log m)', space: 'O(1)', reason: 'One pass per bit of the larger number m, about log2 m passes, with only the two numbers and a counter as state.' },
  run({ start, goal }, t) {
    let s = start;
    let g = goal;
    let flips = 0;
    const pic = () => bitsPic(FLIP_W, [{ label: 'start', value: s }, { label: 'goal', value: g }], null);
    t.emit('init', 2, 'flips = 0: no bit position has been compared yet.', pic(), [['start', s], ['goal', g], ['flips', flips]]);
    for (;;) {
      const more = s > 0 || g > 0;
      t.emit('check', 3, more ? `start = ${S(s)}, goal = ${S(g)}: at least one still has bits to compare.` : 'Both numbers are 0: every bit position has been compared.', pic(), [['start', s], ['goal', g], ['flips', flips]]);
      if (!more) break;
      const differ = s % 2 !== g % 2;
      t.emit('compare', 4, differ ? `Lowest bits are ${S(s % 2)} and ${S(g % 2)}: they differ, so this bit must be flipped.` : `Lowest bits are both ${S(s % 2)}: no flip needed here.`, pic(), [['start % 2', s % 2], ['goal % 2', g % 2], ['flips', flips]]);
      if (differ) {
        flips++;
        t.emit('count', 5, `flips is now ${S(flips)}.`, pic(), [['flips', flips]]);
      }
      s = Math.floor(s / 2);
      t.emit('halve', 7, `Halve start: it is now ${S(s)}.`, pic(), [['start', s], ['goal', g], ['flips', flips]]);
      g = Math.floor(g / 2);
      t.emit('halve', 8, `Halve goal: it is now ${S(g)}.`, pic(), [['start', s], ['goal', g], ['flips', flips]]);
    }
    t.emit('return', 10, `Return ${S(flips)}: that many bit positions differ between ${S(start)} and ${S(goal)}.`, bitsPic(FLIP_W, [{ label: 'start', value: start }, { label: 'goal', value: goal }], null), [['answer', flips]]);
    return flips;
  },
};

export const minBitFlips: AlgorithmDef<FlipIn, number> = {
  id: 'min-bit-flips',
  title: 'Minimum bit flips to convert a number',
  source: credit(377, 'Minimum Bit Flips to Convert Number', 246, 'minimum-bit-flips-to-convert-number'),
  family: 'bits',
  catalogueIds: ['t0377'],
  fields: [
    { name: 'start', label: 'start', hint: 'A whole number from 0 to 1,023.' },
    { name: 'goal', label: 'goal', hint: 'A whole number from 0 to 1,023.' },
  ],
  limits: '0 ≤ start, goal ≤ 1,023 (the original allows up to 10⁹; ten bits keep the picture readable).',
  parse: (raw) => twoInts(raw, 'start', 0, 1023, 'goal', 0, 1023),
  optimalName: 'XOR, then count the set bits',
  approaches: [flipsBrute],
  listing: `function solve({ start, goal }) {
  let diff = start ^ goal;
  let flips = 0;
  while (diff !== 0) {
    diff = diff & (diff - 1);
    flips++;
  }
  return flips;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which counts the bits that differ between start and goal.', 'Each differing bit needs exactly one flip, and matching bits need none.', 'The input object is destructured so start and goal can be used by name.', 'A plain function keeps the idea visible; nothing here needs a class.', 'Comparing two numbers bit by bit.'),
    N(2, 'Marks every bit position where start and goal differ.', 'XOR gives 1 exactly where the two bits differ, so its 1 bits are the flips needed.', 'One XOR of the two numbers, done on all bits at once.', 'Comparing bit by bit in a loop gives the same positions one at a time.', 'Diffing two bitmasks, Hamming distance between codes.'),
    N(3, 'Starts the flip count at zero.', 'No differing bit has been counted yet.', 'A let, because it grows inside the loop.', 'The count is the number of loop passes, so it must start at zero.', 'Any counter that grows inside a loop.'),
    N(4, 'Keeps going while some differing bit is left.', 'Each pass removes one 1 bit of diff, so the loop runs once per flip.', 'diff !== 0 means at least one 1 bit remains.', 'Looping over all bit positions works too, but takes a pass for every matching bit as well.', 'Consuming a set of flags one at a time.'),
    N(5, 'Clears the lowest 1 bit of diff.', 'n & (n − 1) removes exactly the lowest set bit, the same trick as counting set bits.', 'diff − 1 flips the lowest 1 and the 0s below it; the AND keeps only the bits above it.', 'Shifting diff right by one each pass also counts, but visits the 0 bits too.', 'Iterating over the members of a bitmask.'),
    N(6, 'Counts the flip for the bit just cleared.', 'One cleared bit is one position that must be flipped.', 'flips++ adds one.', 'Counting before or after the clear gives the same total.', 'Counting loop passes.'),
    N(8, 'Returns the number of flips.', 'Every differing bit was cleared and counted once.', 'Plain return of the counter.', 'Nothing else needs computing.', 'The end of a counting loop.'),
  ],
  complexity: { time: 'O(k)', space: 'O(1)', reason: 'One XOR, then one pass per differing bit k (at most the bit length of the larger number).' },
  run({ start, goal }, t) {
    let diff = start ^ goal;
    t.emit('xor', 2, `start ^ goal = ${S(start)} ^ ${S(goal)} = ${S(diff)}: its 1 bits are the positions that differ.`, bitsPic(FLIP_W, [{ label: 'start', value: start }, { label: 'goal', value: goal }, { label: 'diff', value: diff }], 2), [['start', start], ['goal', goal], ['diff', diff]]);
    let flips = 0;
    t.emit('init', 3, 'flips = 0: no differing bit has been counted yet.', bitsPic(FLIP_W, [{ label: 'diff', value: diff }], 0), [['diff', diff], ['flips', flips]]);
    for (;;) {
      t.emit('check', 4, diff !== 0 ? `diff = ${S(diff)} still has a 1 bit to count.` : 'diff is 0: every differing bit has been counted.', bitsPic(FLIP_W, [{ label: 'diff', value: diff }], 0), [['diff', diff], ['flips', flips]]);
      if (diff === 0) break;
      const before = diff;
      diff = diff & (diff - 1);
      t.emit('clear', 5, `${S(before)} & ${S(before - 1)} = ${S(diff)}: the lowest differing bit is cleared.`, bitsPic(FLIP_W, [{ label: 'diff', value: before }, { label: 'diff − 1', value: before - 1 }, { label: 'diff & (diff − 1)', value: diff }], 2), [['diff', diff], ['flips', flips]]);
      flips++;
      t.emit('count', 6, `flips is now ${S(flips)}.`, bitsPic(FLIP_W, [{ label: 'diff', value: diff }], 0), [['diff', diff], ['flips', flips]]);
    }
    t.emit('return', 8, `Return ${S(flips)}: that many bits must be flipped to turn ${S(start)} into ${S(goal)}.`, bitsPic(FLIP_W, [{ label: 'start', value: start }, { label: 'goal', value: goal }], null), [['answer', flips]]);
    return flips;
  },
  oracle({ start, goal }) {
    // Pad both binary strings to the same length and count mismatched characters.
    const a = start.toString(2).padStart(12, '0');
    const b = goal.toString(2).padStart(12, '0');
    let c = 0;
    for (let k = 0; k < 12; k++) if (a[k] !== b[k]) c++;
    return c;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A flip changes one bit of a number from 0 to 1 or from 1 to 0. Given two whole numbers start and goal, find the fewest flips that turn start into goal.',
    inputFormat: 'Two whole numbers, start and goal.',
    outputFormat: 'The minimum number of bit flips.',
    intuition: 'Bits that already match never need touching, and each mismatched bit needs exactly one flip. XOR marks the mismatches; count its 1 bits.',
    bruteForce: 'Walk both numbers bit by bit with % 2 and halving, counting positions where the bits differ. O(log m) for the larger number m.',
    optimal: 'Compute start ^ goal, then count its set bits with the n & (n − 1) loop. O(k) for k differing bits.',
    edgeCases: ['start equal to goal: XOR is 0 and the answer is 0.', 'Numbers of different lengths: the shorter one’s leading zeros still count against the longer one’s 1s.', 'One of them is 0: the answer is the set-bit count of the other.'],
    mistakes: ['Stopping the comparison loop when either number reaches 0, which misses the high bits of the longer one.', 'Counting differing decimal digits instead of bits.', 'Using AND or OR instead of XOR to find the differences.'],
    hints: ['Which bitwise operator gives 1 exactly where two bits differ?', 'Once you have that number, which earlier problem finishes the job?'],
    interview: 'Name the answer as the Hamming distance between start and goal, reduce it to popcount(start ^ goal), and reuse the set-bit counting loop.',
  },
  examples: [
    { name: 'Three bits differ', raw: { start: '10', goal: '7' }, why: '1010 and 0111 differ at bits 0, 2 and 3.' },
    { name: 'Different lengths', raw: { start: '3', goal: '4' }, why: '011 and 100 differ at every position.' },
    { name: 'Already equal', raw: { start: '5', goal: '5' }, why: 'No bit differs: XOR is 0 and the loop never runs.' },
    { name: 'From zero', raw: { start: '0', goal: '9' }, why: 'The answer is the number of 1 bits in 9.' },
  ],
  generate(rand) {
    const start = randInt(rand, 0, 1023);
    const goal = rand() < 0.1 ? start : randInt(rand, 0, 1023);
    return { start: S(start), goal: S(goal) };
  },
};
