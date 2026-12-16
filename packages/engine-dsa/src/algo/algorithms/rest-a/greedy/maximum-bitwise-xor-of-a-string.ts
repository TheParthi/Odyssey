import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly t: string;
}

const TITLE = 'Maximum Bitwise XOR of a string';
const MAX_LEN = 6;

const header = solveNote(
  'returns, as a binary string, the largest XOR of s with any rearrangement of t',
  's and t',
  'A plain function is enough: the answer is one string built from a few counters.',
  'Matching two sets of on/off switches so that as many high positions as possible differ.',
);

/** Brute force: s, the arrangement being tried and the best XOR, as bits. Greedy: s with the positions already set to 1. */
function picture(v: Vars, input: In): Viz {
  const n = input.s.length;
  if (typeof v['sv'] === 'number' || typeof v['mask'] === 'number') {
    const rows: Array<{ label: string; value: number }> = [{ label: 's', value: parseInt(input.s, 2) }];
    if (typeof v['mask'] === 'number') rows.push({ label: 't arranged', value: v['mask'] });
    if (typeof v['best'] === 'number') rows.push({ label: 'best', value: v['best'] });
    return { kind: 'bits', width: n, rows, hot: rows.length - 1 };
  }
  const out = typeof v['out'] === 'string' ? v['out'] : '';
  const marks: Record<string, number> = {};
  if (out.length < n && typeof v['zeros'] === 'number') marks['next'] = out.length;
  const highlight = [...out].flatMap((c, k) => (c === '1' ? [k] : []));
  return arrayViz([...input.s].map(Number), { marks, highlight });
}

export const maximumBitwiseXorOfAString = problem<In, string>({
  id: 'maximum-bitwise-xor-of-a-string',
  title: TITLE,
  source: restCredit(1317, TITLE, [tufPage('maximum-bitwise-xor-of-a-string', TITLE)]),
  family: 'greedy',
  catalogueIds: ['t1317'],
  fields: [
    { name: 's', label: 's (fixed)', hint: `A string of 0s and 1s, 1 to ${S(MAX_LEN)} characters.` },
    { name: 't', label: 't (may be rearranged)', hint: 'A string of 0s and 1s, the same length as s.' },
  ],
  limits: `1 ≤ length ≤ ${S(MAX_LEN)}, both strings the same length, only 0 and 1. (The original allows 2 × 10^5 characters; six keep the try-every-arrangement version short.)`,
  parse(raw): Parsed<In> {
    const opts = { min: 1, max: MAX_LEN, alphabet: /^[01]+$/, describe: 'the characters 0 and 1' };
    const s = word(raw['s'], 's', opts);
    if (!s.ok) return s;
    const t = word(raw['t'], 't', opts);
    if (!t.ok) return t;
    if (t.input.length !== s.input.length) return err('t', `t has ${S(t.input.length)} characters but s has ${S(s.input.length)}; they must be the same length.`);
    return { ok: true, input: { s: s.input, t: t.input } };
  },
  oracle({ s, t }) {
    const seen = new Set<string>();
    const arrange = (rest: string, built: string): void => {
      if (rest.length === 0) {
        seen.add(built);
        return;
      }
      for (let k = 0; k < rest.length; k++) arrange(rest.slice(0, k) + rest.slice(k + 1), built + rest.charAt(k));
    };
    arrange(t, '');
    let best = '';
    for (const a of seen) {
      const x = [...s].map((c, k) => (c === a.charAt(k) ? '0' : '1')).join('');
      if (x > best) best = x;
    }
    return best;
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Try every arrangement of t',
    idea: 'An arrangement of t is any n-bit pattern with the same number of 1s as t. Run through all 2^n patterns, keep those with the right count of 1s, XOR each with s and remember the largest value.',
    watch: ['n', 'ones', 'sv', 'best', 'mask', 'bits', 'left'],
    listing: `function solve({ s, t }) {
  const n = s.length;
  const ones = t.split('').filter((c) => c === '1').length;
  const sv = parseInt(s, 2);
  let best = 0;
  for (let mask = 0; mask < 2 ** n; mask++) {
    let bits = 0;
    let left = mask;
    while (left > 0) {
      bits += left & 1;
      left = left >> 1;
    }
    if (bits === ones) {
      best = Math.max(best, sv ^ mask);
    }
  }
  return best.toString(2).padStart(n, '0');
}`,
    notes: [
      header,
      N(2, 'Stores the length of the strings.', 'Every arrangement and the answer have exactly n bits.', 'n is s.length, which equals t.length.', 'Reading s.length again in each loop works but repeats itself.', 'Naming a size used several times.'),
      N(3, 'Counts the 1s in t.', 'Rearranging t keeps its number of 1s, so an arrangement is any pattern with that count.', 'split makes characters, filter keeps the 1s, length counts them.', 'A loop with a counter gives the same count step by step.', 'Describing a rearrangement by what it keeps.'),
      N(4, 'Reads s as a binary number.', 'XOR with a number pattern is then a single operation.', 'parseInt with base 2 turns "101" into 5.', 'XORing character by character works but needs a loop per pattern.', 'Treating a bit string as a number.'),
      N(5, 'Starts the best XOR at 0.', 'Every XOR is at least 0, so any tested pattern can only match or beat it.', 'A running maximum starting at the smallest possible value.', 'Starting at -1 needs a special case for the output.', 'Running maximum over candidates.'),
      N(6, 'Runs through every n-bit pattern.', 'Each arrangement of t is one of these patterns.', 'mask goes from 0 to 2^n - 1; its bits are a candidate t.', 'Generating only arrangements with recursion avoids the wasted patterns.', 'Enumerating all subsets or bit patterns of size n.'),
      N(7, 'Starts the count of 1s in this pattern.', 'Only patterns with as many 1s as t are real arrangements.', 'A counter set to 0 for every pattern.', 'A built-in popcount would hide the counting.', 'Counting set bits by hand.'),
      N(8, 'Copies the pattern into left for counting.', 'The count loop shifts its number away; mask must stay intact.', 'left starts equal to mask.', 'Shifting mask itself would break the outer loop.', 'Working on a copy of a loop variable.'),
      N(9, 'Keeps going while left still has a 1 bit.', 'Once left is 0, every set bit has been counted.', 'Compares left with 0 before each pass.', 'Looping exactly n times would also work but does extra passes for small masks.', 'Popcount by repeated shifting.'),
      N(10, 'Adds the lowest bit of left to the count.', 'A 1 in the lowest place is one more set bit.', 'left & 1 is 1 when the lowest bit is set, else 0.', 'left % 2 gives the same bit for non-negative numbers.', 'Reading the lowest bit of a number.'),
      N(11, 'Drops the lowest bit of left.', 'The next bit moves into the lowest place for the next pass.', 'left >> 1 shifts every bit one place right.', 'Dividing by 2 and rounding down does the same.', 'Walking through the bits of a number.'),
      N(13, 'Checks that the pattern has exactly as many 1s as t.', 'Only then is it a rearrangement of t.', 'Compares the counted bits with ones.', 'Testing <= ones would allow creating 1s that t does not have.', 'Filtering candidates by an invariant.'),
      N(14, 'Keeps the larger of best and this XOR.', 'The answer is the largest XOR over all arrangements.', 'sv ^ mask is the XOR; Math.max keeps the bigger number.', 'Comparing binary strings would also work because they have equal length.', 'Updating a running maximum.'),
      N(17, 'Returns the best XOR as an n-character binary string.', 'The answer keeps leading zeros so it has the same length as s.', 'toString(2) gives binary; padStart adds the missing leading zeros.', 'Returning the number would lose the leading zeros.', 'Formatting a number back as a fixed-width bit string.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(1)', reason: 'All 2^n patterns are tried and each is counted bit by bit; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Spend the right bit of t from the left',
    idea: 'Count the 0s and 1s of t. Walk s from its most significant position: a 1 wants a 0 from t and a 0 wants a 1. Give the wanted bit while any are left, since a 1 in a higher place beats any number of lower 1s; otherwise the position must take the other bit and gives 0.',
    watch: ['ones', 'c', 'zeros', 'out'],
    listing: `function solve({ s, t }) {
  let ones = 0;
  for (const c of t) {
    if (c === '1') {
      ones++;
    }
  }
  let zeros = t.length - ones;
  let out = '';
  for (const c of s) {
    if (c === '1' && zeros > 0) {
      zeros--;
      out += '1';
    } else if (c === '0' && ones > 0) {
      ones--;
      out += '1';
    } else if (c === '1') {
      ones--;
      out += '0';
    } else {
      zeros--;
      out += '0';
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the count of 1s in t at zero.', 'Only how many 1s and 0s t has matters, because t may be rearranged freely.', 'A counter filled by the loop below.', 'split and filter would count in one line but hide the steps.', 'Reducing a rearrangeable string to counts.'),
      N(3, 'Visits each character of t.', 'Every character is either a 1 or a 0 that can be placed anywhere.', 'for...of walks the characters in order.', 'An index loop works too; the position of a bit in t does not matter.', 'Counting characters of a string.'),
      N(4, 'Checks whether this character of t is a 1.', 'Only 1s add to ones; the 0s are the rest.', 'Compares the character with \'1\'.', 'Number(c) added to ones would do it without a branch.', 'Classifying characters while counting.'),
      N(5, 'Counts one more 1 in t.', 'This 1 can later be placed under a 0 of s.', 'ones++ adds one.', 'Storing the positions of 1s is unnecessary because order does not matter.', 'Tallying a character class.'),
      N(8, 'Works out how many 0s t has.', 'Every character that is not a 1 is a 0.', 't.length minus the count of 1s.', 'Counting 0s in the loop as well would need a second branch.', 'Deriving one count from another.'),
      N(9, 'Starts the answer as an empty string.', 'The answer is built one position at a time, most significant first.', 'Each pass of the loop appends one character.', 'Building an array and joining it would suit very long strings better.', 'Building an output string from left to right.'),
      N(10, 'Visits the positions of s from the left.', 'The leftmost position is worth the most, so it gets first pick of t\'s bits.', 'for...of walks s in order.', 'Walking from the right would waste good bits on low positions.', 'Greedy choices in order of value.'),
      N(11, 'Checks whether s has a 1 here and t still has a 0 to give.', 'A 1 XOR 0 is 1, so this position can be a 1 in the answer.', 'Both conditions must hold; && stops at the first false one.', 'Giving a 1 here would make this position 0 for no gain.', 'Matching opposite values greedily.'),
      N(12, 'Uses one 0 of t.', 'That 0 is now placed under this position.', 'zeros-- removes it from the pool.', 'Not counting it down could spend the same 0 twice.', 'Consuming a resource from a pool.'),
      N(13, 'Writes a 1 into the answer.', '1 XOR 0 gives 1 in this place.', 'Appends the character \'1\'.', 'Writing the XOR of the two bits gives the same value.', 'Appending to the output.'),
      N(14, 'Otherwise checks whether s has a 0 here and t still has a 1.', 'A 0 XOR 1 is 1, so this position can still be a 1 in the answer.', 'Tested only when the first branch did not apply.', 'Swapping the order of the two branches gives the same answers.', 'Second case of a greedy match.'),
      N(15, 'Uses one 1 of t.', 'That 1 is now placed under this position.', 'ones-- removes it from the pool.', 'Not counting it down could spend the same 1 twice.', 'Consuming a resource from a pool.'),
      N(16, 'Writes a 1 into the answer.', '0 XOR 1 gives 1 in this place.', 'Appends the character \'1\'.', 'Writing the XOR of the two bits gives the same value.', 'Appending to the output.'),
      N(17, 'Otherwise checks whether s has a 1 here (and t has no 0s left).', 'The only bits left are 1s, so this position is forced to 1 XOR 1.', 'Reached only when the wanted bit has run out.', 'Merging this with the last branch would lose track of which pool shrinks.', 'Handling the forced choice when a pool is empty.'),
      N(18, 'Uses one 1 of t, the only kind left.', 'The counts stay true: every position takes exactly one bit of t.', 'ones-- removes it from the pool.', 'Skipping the count still gives the right answer here, but the counters would stop meaning anything.', 'Keeping counters honest after a forced choice.'),
      N(19, 'Writes a 0 into the answer.', '1 XOR 1 gives 0 in this place.', 'Appends the character \'0\'.', 'No better bit is available for this position.', 'Appending a forced value to the output.'),
      N(21, 'Uses one 0 of t: s has a 0 here and t has no 1s left.', 'Only 0s remain, so this position is forced to 0 XOR 0.', 'zeros-- removes it from the pool.', 'Skipping the count still gives the right answer here, but the counters would stop meaning anything.', 'Keeping counters honest after a forced choice.'),
      N(22, 'Writes a 0 into the answer.', '0 XOR 0 gives 0 in this place.', 'Appends the character \'0\'.', 'No better bit is available for this position.', 'Appending a forced value to the output.'),
      N(25, 'Returns the answer string.', 'Every position received one bit of t, chosen to maximise from the left.', 'out has exactly n characters, leading zeros kept.', 'Converting to a number would drop leading zeros.', 'Returning a greedily built result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass counts the bits of t and one pass builds the answer; the answer string itself takes O(n) memory.' },
  },
  teaching: {
    statement: 'You get two binary strings s and t of the same length. The characters of s stay where they are, but you may reorder the characters of t any way you like. Return, as a binary string of the same length, the largest value that s XOR t can take.',
    inputFormat: 's: a string of 0s and 1s. t: a string of 0s and 1s with the same length.',
    outputFormat: 'A binary string of the same length: the largest possible XOR, with leading zeros kept.',
    intuition: 'A XOR bit is 1 when the two bits differ. Under a 1 of s you want a 0 from t, under a 0 of s you want a 1. Because a 1 in a higher place beats all the lower places together, hand out the wanted bits from the left until they run out.',
    bruteForce: 'Try every arrangement of t (every n-bit pattern with the same number of 1s), XOR it with s and keep the largest: O(2^n · n).',
    optimal: 'Count the 0s and 1s of t, then walk s from the left giving each position the opposite bit while any remain: O(n).',
    edgeCases: ['Length 1 → only one arrangement; the answer is s XOR t.', 't all 1s → every arrangement is the same and the answer is s with every bit flipped.', 'The answer can start with 0s; they must be kept in the output.', 't has more of the wanted bit than s needs → the extra bits go to the rightmost positions and give 0s there.'],
    mistakes: ['Dropping leading zeros by converting the answer to a number.', 'Handing out bits from the right, which wastes them on low positions.', 'Forgetting that t\'s counts are fixed: a position can only receive a bit that is still left.'],
    hints: ['Does the order of the characters in t matter, or only how many 1s it has?', 'Which position of the answer is worth the most, and what does it need from t?'],
    interview: 'Note that t is really just two counts. Explain the left-to-right greedy with the place-value argument (2^i > 2^(i-1) + … + 1), then give the O(n) code and mention that the output length stays n.',
  },
  examples: [
    { name: 'Every position can be a 1', raw: { s: '1100', t: '1010' }, why: 't has two 0s for the two 1s of s and two 1s for the two 0s, so the answer is 1111.' },
    { name: 'Run out of 1s', raw: { s: '0110', t: '1000' }, why: 'The single 1 of t goes to the first 0 of s; the last 0 of s has to take a 0, so the answer is 1110.' },
    { name: 'Run out of 0s', raw: { s: '111', t: '011' }, why: 'Only one 0 is available, and it goes to the leftmost 1; the other two positions are 1 XOR 1, so the answer is 100.' },
    { name: 'Length one', raw: { s: '0', t: '0' }, why: 'The smallest input: one arrangement, and 0 XOR 0 is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const bit = (): string => (rand() < 0.5 ? '0' : '1');
    return { s: Array.from({ length: n }, bit).join(''), t: Array.from({ length: n }, bit).join('') };
  },
});
