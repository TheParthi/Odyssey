import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly a: number[];
  readonly b: number[];
  readonly c: number[];
}

const header = solveNote(
  'returns how many ways of taking one value from each of a, b and c give an XOR with an even number of 1-bits',
  'a, b and c',
  'A plain function is enough: three short lists in, one count out, nothing kept between calls.',
  'Counting combinations from several groups that must satisfy one parity rule together.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The three chosen values, their XOR and what is left of it to count (brute). */
function brutePic(v: Vars, input: In): Viz {
  const i = num(v['i']);
  const j = num(v['j']);
  const k = num(v['k']);
  const rows: { label: string; value: number }[] = [];
  if (i !== null && j !== null && k !== null && i < input.a.length && j < input.b.length && k < input.c.length) {
    const av = input.a[i] ?? 0;
    const bv = input.b[j] ?? 0;
    const cv = input.c[k] ?? 0;
    rows.push({ label: `a[${S(i)}]`, value: av }, { label: `b[${S(j)}]`, value: bv }, { label: `c[${S(k)}]`, value: cv }, { label: 'a ^ b ^ c', value: av ^ bv ^ cv });
  }
  const x = num(v['x']);
  if (x !== null) rows.push({ label: 'x (1-bits not yet counted)', value: x });
  if (rows.length === 0) rows.push({ label: 'nothing chosen yet', value: 0 });
  return { kind: 'bits', width: 7, rows, hot: rows.length - 1 };
}

/** The value being classified and what is left of it (optimal), or the six group sizes. */
function optimalPic(v: Vars): Viz {
  const arr = Array.isArray(v['arr']) ? (v['arr'] as number[]) : null;
  const t = num(v['t']);
  if (arr !== null && t !== null && t < arr.length) {
    const rows = [{ label: `value ${S(arr[t] ?? 0)} (index ${S(t)})`, value: arr[t] ?? 0 }];
    const x = num(v['x']);
    if (x !== null) rows.push({ label: 'x (1-bits not yet counted)', value: x });
    return { kind: 'bits', width: 7, rows, hot: rows.length - 1 };
  }
  const names = ['ea', 'eb', 'ec', 'oa', 'ob', 'oc'];
  const vals = names.map((n) => num(v[n])).filter((x): x is number => x !== null);
  return arrayViz(vals, { marks: {}, highlight: vals.length > 0 ? [vals.length - 1] : [] });
}

export const countTripletsWithEvenXorSetBitsI = problem<In, number>({
  id: 'count-triplets-with-even-xor-set-bits-i',
  title: 'Count Triplets with Even XOR Set Bits I',
  source: restCredit(515, 'Count Triplets with Even XOR Set Bits I', [
    tufPage('count-triplets-with-even-xor-set-bits-i', 'Count Triplets with Even XOR Set Bits I'),
    doocs(3199, 'Count Triplets with Even XOR Set Bits I'),
    leetcode('count-triplets-with-even-xor-set-bits-i', 3199, 'Count Triplets with Even XOR Set Bits I'),
  ]),
  family: 'bits',
  catalogueIds: ['t0515'],
  fields: [
    { name: 'a', label: 'List a', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 5 of them.' },
    { name: 'b', label: 'List b', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 5 of them.' },
    { name: 'c', label: 'List c', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 5 of them.' },
  ],
  limits: 'Each list holds 1–5 numbers from 0 to 100. (The original allows up to 100 numbers per list; five keeps all 125 triplets of the brute force inside the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['a'], 'a', { min: 1, max: 5, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const b = intList(raw['b'], 'b', { min: 1, max: 5, lo: 0, hi: 100 });
    if (!b.ok) return b;
    const c = intList(raw['c'], 'c', { min: 1, max: 5, lo: 0, hi: 100 });
    if (!c.ok) return c;
    return { ok: true, input: { a: a.input, b: b.input, c: c.input } };
  },
  oracle({ a, b, c }) {
    let total = 0;
    for (const x of a) for (const y of b) for (const z of c) if ((x ^ y ^ z).toString(2).split('1').length % 2 === 1) total += 1;
    return total;
  },
  format: (o) => S(o),
  pic: brutePic,
  brute: {
    name: 'XOR every triplet and count its 1-bits',
    idea: 'Take every value of a with every value of b and every value of c, XOR the three, count the 1-bits of the result and keep the triplets whose count is even. With lengths p, q and r that is p·q·r triplets, each needing its own bit count.',
    watch: ['i', 'j', 'k', 'x', 'bits', 'count'],
    listing: `function solve({ a, b, c }) {
  let count = 0;
  let i = 0;
  let j = 0;
  let k = 0;
  let x = 0;
  let bits = 0;
  for (i = 0; i < a.length; i++) {
    for (j = 0; j < b.length; j++) {
      for (k = 0; k < c.length; k++) {
        x = a[i] ^ b[j] ^ c[k];
        bits = 0;
        while (x > 0) {
          x = x & (x - 1);
          bits++;
        }
        if (bits % 2 === 0) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of good triplets at zero.', 'Every triplet with an even 1-bit count adds one, so the tally starts empty.', 'A plain counter that only goes up.', 'Collecting the triplets in a list would also work but only the count is asked for.', 'Any count-the-matches search.'),
      N(3, 'Declares the index i into a before the loops.', 'i is watched on every step; declaring it once keeps it out of the temporal dead zone.', 'let i = 0, reused by the outer for loop.', 'Declaring it in the for header would hide it from the trace between passes.', 'Loop counters that a trace keeps showing.'),
      N(4, 'Declares the index j into b before the loops.', 'j is watched too, so it is declared once up front like i.', 'let j = 0, reused by the middle for loop.', 'A const inside the loop would be recreated on every pass.', 'Nested loops whose counters are all on screen.'),
      N(5, 'Declares the index k into c before the loops.', 'k picks the third value of each triplet and is watched like i and j.', 'let k = 0, reused by the inner for loop.', 'Nothing simpler names the third position.', 'The innermost counter of a triple loop.'),
      N(6, 'Declares x, the XOR whose 1-bits are being counted.', 'x is worn down bit by bit while counting, so it needs its own variable.', 'let x = 0; each triplet overwrites it.', 'Counting on a copy keeps the triplet values themselves unchanged.', 'A scratch value consumed by a counting loop.'),
      N(7, 'Declares bits, the 1-bit count of the current XOR.', 'The parity test needs this count after the counting loop ends.', 'let bits = 0; reset for every triplet.', 'Tracking only a true/false parity flag would also work; a count is easier to read.', 'Popcount (population count) calculations.'),
      N(8, 'Picks the value taken from a.', 'Every value of a may be the first member of a good triplet.', 'i runs over every index of a.', 'There is no order to exploit here, so every index is visited.', 'The outer loop of an all-combinations search.'),
      N(9, 'Picks the value taken from b.', 'Each value of a must be tried with every value of b.', 'j runs over every index of b.', 'Starting j anywhere but 0 would skip triplets; the lists are separate, so no j > i rule applies.', 'Pairing every member of one group with every member of another.'),
      N(10, 'Picks the value taken from c.', 'Each (a, b) pair must be tried with every value of c.', 'k runs over every index of c.', 'The same index rule as j: the three lists are independent.', 'Completing a combination with one choice from a third group.'),
      N(11, 'XORs the three chosen values.', 'The rule is about the 1-bits of exactly this XOR.', 'The ^ operator works bit by bit; ^ is associative so the order does not matter.', 'Adding the values instead would mix carries into the bits and give a different number.', 'Combining values bit by bit before inspecting the bits.'),
      N(12, 'Resets the 1-bit count for this triplet.', 'The previous triplet’s count must not leak into this one.', 'bits goes back to 0.', 'Declaring bits fresh here would do the same but drop it from the trace.', 'Resetting an accumulator per item.'),
      N(13, 'Keeps going while x still has a 1-bit.', 'Each pass removes exactly one 1-bit, so the loop runs once per 1-bit.', 'x > 0 is false only when every bit is 0.', 'Testing all 7 positions would also work but always takes 7 passes.', 'Brian Kernighan’s bit-counting loop.'),
      N(14, 'Switches off the lowest 1-bit of x.', 'x - 1 flips the lowest 1-bit and every 0 below it, so the AND clears just that bit.', 'x & (x - 1) leaves all higher bits as they were.', 'x >> 1 with a test of x & 1 visits 0-bits too.', 'Removing one set bit at a time.'),
      N(15, 'Counts the 1-bit just removed.', 'One pass of the loop removed one 1-bit.', 'bits grows by one.', 'Nothing simpler records it.', 'Tallying inside a bit loop.'),
      N(17, 'Checks whether the count of 1-bits is even.', 'Only triplets with an even count are wanted; zero counts as even.', 'bits % 2 is 0 for even counts.', '(bits & 1) === 0 tests the same thing with a bit operation.', 'Parity checks on bit counts.'),
      N(18, 'Counts this triplet as good.', 'Its XOR has an even number of 1-bits.', 'count grows by one.', 'Storing the triplet would also be possible but is not asked for.', 'Counting matches.'),
      N(23, 'Returns the number of good triplets.', 'Every triplet has been XORed and judged.', 'count already holds the total.', 'Returning the list of triplets would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(p·q·r·log V)', space: 'O(1)', reason: 'Every one of the p·q·r triplets is XORed and its bits counted, at most log V passes each (V = 100 here, so 7 bits); only a few counters are stored.' },
  },
  optimal: {
    name: 'Count even and odd values per list, then multiply',
    idea: 'The number of 1-bits of a ^ b ^ c has the same parity as the 1-bit counts of a, b and c added together, because XOR cancels 1-bits only in pairs. So each value only matters as "even" or "odd". Count both kinds in each list once, then the good triplets are those with zero or two odd members: four products added up.',
    watch: ['ea', 'eb', 'ec', 'oa', 'ob', 'oc', 'arr', 't', 'x', 'bits', 'even'],
    pic: optimalPic,
    listing: `function solve({ a, b, c }) {
  const ea = evenCount(a);
  const eb = evenCount(b);
  const ec = evenCount(c);
  const oa = a.length - ea;
  const ob = b.length - eb;
  const oc = c.length - ec;
  return ea * eb * ec + ea * ob * oc + oa * eb * oc + oa * ob * ec;
}
function evenCount(arr) {
  let even = 0;
  let t = 0;
  let x = 0;
  let bits = 0;
  for (t = 0; t < arr.length; t++) {
    x = arr[t];
    bits = 0;
    while (x > 0) {
      x = x & (x - 1);
      bits++;
    }
    if (bits % 2 === 0) {
      even++;
    }
  }
  return even;
}`,
    notes: [
      header,
      N(2, 'Counts the values of a with an even number of 1-bits.', 'Only the parity of each value matters, so a is reduced to two numbers: evens and odds.', 'evenCount walks a once and returns how many values have an even 1-bit count.', 'Storing the parity of every value would also work, but only the totals are needed.', 'Reducing a list to the few categories a rule depends on.'),
      N(3, 'Counts the even-parity values of b.', 'b gets the same treatment as a, independently.', 'The same helper, called on b.', 'Writing the loop three times would repeat code for no gain.', 'Applying one classifier to several groups.'),
      N(4, 'Counts the even-parity values of c.', 'The third list is classified the same way.', 'The same helper, called on c.', 'A loop over [a, b, c] would also do it; three named calls read more plainly.', 'Finishing the per-group summary.'),
      N(5, 'Works out how many values of a are odd-parity.', 'Every value is either even or odd parity, so the odds are the rest.', 'The list length minus the even count.', 'Counting odds in the helper too would be a second tally of the same thing.', 'Getting the complement of a count for free.'),
      N(6, 'Works out the odd-parity values of b.', 'The same complement rule as for a.', 'The length of b minus its even count eb.', 'Nothing simpler gives the count.', 'Complement counting.'),
      N(7, 'Works out the odd-parity values of c.', 'The same complement rule as for a and b.', 'The length of c minus its even count ec.', 'Nothing simpler gives the count.', 'Complement counting.'),
      N(8, 'Adds up the four ways a triplet can have an even total parity.', 'Parities add like 0/1 counts: the total is even with no odd member or with exactly two odd members.', 'Each product counts one pattern: even-even-even, even-odd-odd, odd-even-odd, odd-odd-even.', 'Total triplets minus the odd patterns gives the same number with more arithmetic.', 'Counting combinations by category instead of one by one.'),
      N(10, 'Declares the helper that counts even-parity values in one list.', 'All three lists need the same count, so it is written once.', 'It takes the list arr and returns a number; arr is not changed.', 'An inline loop in solve would have to be written three times.', 'Small helpers that classify the items of a list.'),
      N(11, 'Starts the count of even-parity values at zero.', 'Each even-parity value found adds one.', 'A plain counter.', 'Counting odd values instead would work equally well.', 'Tallying items of one kind.'),
      N(12, 'Declares the index t before the loop.', 't is watched on every step, so it is declared once up front.', 'let t = 0, reused by the for loop.', 'A for-header declaration would hide it from the trace between passes.', 'Loop counters shown in a trace.'),
      N(13, 'Declares x, the copy of the value being worn down.', 'The bit loop destroys x, and the list value itself must stay intact.', 'let x = 0; each value overwrites it.', 'Changing arr[t] in place would damage the caller’s list.', 'Scratch copies for destructive loops.'),
      N(14, 'Declares bits, the 1-bit count of the current value.', 'The parity test needs it after the bit loop.', 'let bits = 0; reset per value.', 'A boolean flag flipped each pass would also give the parity.', 'Popcount calculations.'),
      N(15, 'Visits every value of the list once.', 'Each value is classified exactly once, which is what makes this linear.', 't runs from 0 to the last index.', 'There is no order to exploit; a single pass is all that is needed.', 'One-pass classification of a list.'),
      N(16, 'Copies the current value into x.', 'The bit loop below consumes x.', 'x = arr[t], a plain number copy.', 'Reading arr[t] in the loop condition would need it changed, which is not allowed.', 'Preparing a value for a destructive loop.'),
      N(17, 'Resets the 1-bit count for this value.', 'The previous value’s count must not carry over.', 'bits goes back to 0.', 'Nothing simpler resets it.', 'Per-item resets.'),
      N(18, 'Keeps going while x still has a 1-bit.', 'Each pass removes one 1-bit, so the loop runs once per 1-bit.', 'x > 0 is false once every bit is 0.', 'Scanning all 7 positions would include the 0-bits too.', 'Brian Kernighan’s bit-counting loop.'),
      N(19, 'Switches off the lowest 1-bit of x.', 'x - 1 flips the lowest 1-bit and the 0s below it, so the AND clears exactly that bit.', 'x & (x - 1), written back into x.', 'x >> 1 with a test of the last bit works but visits 0-bits too.', 'Removing set bits one at a time.'),
      N(20, 'Counts the 1-bit just removed.', 'Every pass removed exactly one 1-bit.', 'bits grows by one.', 'Nothing simpler records it.', 'Tallying inside a bit loop.'),
      N(22, 'Checks whether this value has an even number of 1-bits.', 'Only the parity class matters for the final formula.', 'bits % 2 === 0; zero counts as even.', '(bits & 1) === 0 is the same test with a bit operation.', 'Parity checks on bit counts.'),
      N(23, 'Counts the value as even parity.', 'It belongs to the even group of this list.', 'even grows by one.', 'Nothing simpler records it.', 'Tallying a category.'),
      N(26, 'Returns how many values of the list have even parity.', 'The caller derives the odd count from it.', 'even already holds the total.', 'Returning both counts as a pair would also work.', 'Returning a summary from a helper.'),
    ],
    complexity: { time: 'O((p + q + r)·log V)', space: 'O(1)', reason: 'Each value of the three lists is classified once, with at most log V bit passes (7 for values up to 100); only six counts are kept, so time is linear in the input.' },
  },
  teaching: {
    statement: 'You get three lists of small whole numbers, a, b and c. Choose one value from each list (any positions). Count how many such choices give a ^ b ^ c (bitwise XOR) whose binary form has an even number of 1-bits. Zero 1-bits counts as even.',
    inputFormat: 'a, b, c: three lists of whole numbers from 0 to 100, each with at least one value.',
    outputFormat: 'One whole number: how many (a value, b value, c value) choices have an XOR with an even number of 1-bits.',
    intuition: 'XOR keeps a bit only where an odd number of the inputs have it, so it removes 1-bits in pairs. The number of 1-bits of the XOR therefore has the same parity as the three 1-bit counts added together. Each value only needs to be labelled even or odd.',
    bruteForce: 'Try all p·q·r triplets, XOR them, count the 1-bits and keep the even ones: O(p·q·r·log V) time.',
    optimal: 'Label every value even or odd parity, count both labels per list, and add the four products whose odd members number zero or two: O((p + q + r)·log V) time, O(1) memory.',
    edgeCases: ['All three lists have one value → there is only one triplet, so the answer is 0 or 1.', 'Values equal to 0 have zero 1-bits, which counts as even.', 'Three equal values XOR to that same value, so their triplet is good exactly when the value itself has even parity.'],
    mistakes: ['Treating zero 1-bits as odd or as a special case — zero is even.', 'Adding the three values instead of XORing them.', 'Counting only the all-even pattern and forgetting the patterns with two odd members.'],
    hints: ['When you XOR two numbers, how does the number of 1-bits change compared with the two counts added?', 'If only the parity of each value matters, how many kinds of value are there in each list?'],
    interview: 'State the parity fact (popcount of x ^ y has the parity of popcount(x) + popcount(y)) and justify it: a bit that both have cancels two 1-bits at once. Then the counting is a small product formula. Mention the O(p·q·r) baseline first.',
  },
  examples: [
    { name: 'Mixed parities', raw: { a: '1, 6, 9', b: '4, 0', c: '3' }, why: 'Some values have odd parity (1, 4) and some even (6, 9, 0, 3), so several patterns contribute.' },
    { name: 'All zeros', raw: { a: '0', b: '0', c: '0' }, why: 'The smallest input: the XOR is 0, which has no 1-bits and so counts as even.' },
    { name: 'One odd triplet', raw: { a: '7', b: '7', c: '7' }, why: '7 ^ 7 ^ 7 = 7 has three 1-bits, so the only triplet is not counted: the answer is 0.' },
    { name: 'Full lists', raw: { a: '100, 63, 2, 85, 40', b: '17, 99, 5', c: '12, 31, 64, 8' }, why: 'Longer lists with large values show the bit loop running for several passes per value.' },
  ],
  generate(rand) {
    const list = (): string => Array.from({ length: randInt(rand, 1, 5) }, () => randInt(rand, 0, rand() < 0.3 ? 8 : 100)).join(', ');
    return { a: list(), b: list(), c: list() };
  },
});
