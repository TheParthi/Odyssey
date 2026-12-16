import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly k: number;
}

const header = solveNote(
  'returns the k-th smallest number written only with the digits 4 and 7, as a string',
  'k',
  'A plain function is enough: the answer is built from k alone, no class or state is kept.',
  'Ranking strings over a two-letter alphabet: lucky numbers, codes over {A, B}, paths in a full binary tree.',
);

const MAX = 200;

function luckyOracle(k: number): string {
  const all: string[] = [];
  let layer = [''];
  for (let len = 1; len <= 8; len++) {
    layer = layer.flatMap((s) => [s + '4', s + '7']);
    all.push(...[...layer].sort((a, b) => Number(a) - Number(b)));
  }
  return all[k - 1] ?? '';
}

export const findTheKthLuckyNumber = problem<In, string>({
  id: 'find-the-kth-lucky-number',
  title: 'Find the Kth Lucky Number',
  source: restCredit(823, 'Find the Kth Lucky Number', [
    page('TakeUForward practice page: "Find the Kth Lucky Number"', 'https://takeuforward.org/practice/dsa/find-the-kth-lucky-number'),
    doocs(2802, 'Find The K-th Lucky Number'),
  ]),
  family: 'math',
  catalogueIds: ['t0823'],
  fields: [{ name: 'k', label: 'k', hint: `One whole number from 1 to ${S(MAX)}: which lucky number to return (1 = the smallest).` }],
  limits: `1 ≤ k ≤ ${S(MAX)} here so the list-building brute force stays readable; the original allows 1 ≤ k ≤ 10⁹ (answers up to about 30 digits, hence a string).`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['k'], 'k', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { k: v.input } };
  },
  oracle: ({ k }) => luckyOracle(k),
  format: (o) => o,
  pic(v, input) {
    const list = Array.isArray(v['list']) ? (v['list'] as string[]) : [];
    const marks: Record<string, number> = {};
    if (typeof v['head'] === 'number' && v['head'] < list.length) marks['head'] = v['head'];
    if (list.length >= input.k) marks['k-1'] = input.k - 1;
    return arrayViz(list.map(Number), { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Build the list in order, shortest first',
    idea: 'Lucky numbers come in order if you take each one already listed and append 4, then 7, to it: 4, 7 give 44, 47, 74, 77, which give 444, … Keep appending until the list holds k numbers, then read entry k. Simple, but it builds all k numbers before the one you want.',
    watch: ['list', 'head'],
    listing: `function solve({ k }) {
  const list = ['4', '7'];
  let head = 0;
  while (list.length < k) {
    list.push(list[head] + '4');
    list.push(list[head] + '7');
    head++;
  }
  return list[k - 1];
}`,
    notes: [
      header,
      N(2, 'Starts the list with the two one-digit lucky numbers.', 'Every longer lucky number is a shorter one with a 4 or 7 added, so these two seed everything.', 'An array of strings, so long answers never lose digits to rounding.', 'Numbers would overflow past about 16 digits; strings never do.', 'Seeding a breadth-first generation of strings.'),
      N(3, 'Sets head to the entry whose children are made next.', 'Entries are extended in list order, which keeps the new ones in increasing order.', 'head starts at 0 and moves forward one entry per pass.', 'Shifting from the front of the array would copy it each time; an index is cheaper.', 'A queue kept as an array plus a read index.'),
      N(4, 'Keeps extending while the list is shorter than k.', 'Once k entries exist, the k-th one is final: nothing added later is smaller.', 'Compares the list length with k before each pass.', 'Generating a fixed number of lengths would build far more than needed.', 'Stopping a generation as soon as the wanted rank exists.'),
      N(5, 'Appends the head entry followed by a 4.', 'Among the two children, the one ending in 4 is smaller, so it goes first.', 'String concatenation: "47" + "4" is "474".', 'Multiplying by 10 and adding 4 works only while the number fits.', 'Making the left child in a level-order walk of a binary tree.'),
      N(6, 'Appends the head entry followed by a 7.', 'The 7-child comes right after the 4-child, keeping the list sorted.', 'String concatenation again, with "7".', 'Pushing both children in one call is equivalent but hides the order.', 'Making the right child in a level-order walk.'),
      N(7, 'Moves head to the next entry to extend.', 'The entry just used has both children in the list now.', 'head grows by one.', 'Removing the used entry would shift every index and break list[k - 1].', 'Advancing the read index of an array queue.'),
      N(9, 'Returns the k-th entry of the list.', 'The list is in increasing order and has at least k entries.', 'Index k - 1 because the list counts from 0.', 'Returning list[head] would be a different entry.', 'Reading a rank from a sorted list.'),
    ],
    complexity: { time: 'O(k log k)', space: 'O(k log k)', reason: 'About k strings are built, and each has about log₂ k digits, so building and storing them costs k · log k character work.' },
  },
  optimal: {
    name: 'Read k + 1 in binary',
    idea: 'There are 2 lucky numbers of length 1, 4 of length 2, 8 of length 3. Writing k + 1 in binary and dropping its leading 1 gives exactly the right length and the right position inside that length: each 0 bit is a 4 and each 1 bit is a 7.',
    watch: ['bits', 'i', 'answer'],
    pic(v) {
      const bits = typeof v['bits'] === 'string' ? v['bits'] : '';
      const answer = typeof v['answer'] === 'string' ? v['answer'] : '';
      const i = typeof v['i'] === 'number' ? v['i'] : -1;
      return textViz(
        [
          { label: 'k + 1 in binary', text: bits, hot: i >= 0 && i < bits.length ? [i] : [], off: bits === '' ? [] : [0] },
          { label: 'answer', text: ' ' + answer, done: Array.from({ length: answer.length }, (_, j) => j + 1) },
        ],
        'each bit after the leading 1 becomes one digit: 0 → 4, 1 → 7',
      );
    },
    listing: `function solve({ k }) {
  const bits = (k + 1).toString(2);
  let answer = '';
  for (let i = 1; i < bits.length; i++) {
    if (bits[i] === '0') {
      answer += '4';
    } else {
      answer += '7';
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Writes k + 1 in binary as a string of 0s and 1s.', 'Lucky numbers of length L are the 2^L binary strings of length L with 0→4 and 1→7; adding 1 to k lines the counts up with powers of two.', 'toString(2) gives base-2 digits; the leading 1 marks the length.', 'Looping to find the length and the offset first gives the same digits with more arithmetic.', 'Ranking objects that are counted by powers of two.'),
      N(3, 'Starts the answer as an empty string.', 'Digits are added left to right, one per bit after the first.', 'An empty string, ready for appends.', 'An array of digits joined at the end does the same.', 'Building an answer of unknown length.'),
      N(4, 'Walks the bits from index 1, skipping the leading 1.', 'The leading 1 only says how long the answer is; it is not a digit of it.', 'i runs from 1 to the last index of bits.', 'Starting at 0 would add one digit too many.', 'Dropping a length marker from a binary code.'),
      N(5, 'Checks whether this bit is 0.', 'A 0 bit picks the smaller digit, 4; a 1 bit picks 7.', 'Compares the character with "0".', 'A lookup table {0: "4", 1: "7"} is the same choice.', 'Mapping a two-symbol code onto two digits.'),
      N(6, 'Adds a 4 to the answer.', 'This position takes the smaller lucky digit.', 'String append with += puts "4" at the end.', 'Building a number would overflow for long answers.', 'Emitting one output symbol per input bit.'),
      N(8, 'Adds a 7 to the answer.', 'This position takes the larger lucky digit.', 'String append with += puts "7" at the end.', 'The same append with the other digit.', 'Emitting one output symbol per input bit.'),
      N(11, 'Returns the finished lucky number.', 'Every bit after the leading 1 has become one digit.', 'The string built in the loop.', 'Converting it to a number would lose digits for large k.', 'Returning a large answer as text.'),
    ],
    complexity: { time: 'O(log k)', space: 'O(log k)', reason: 'k + 1 has about log₂ k bits and the answer has one digit per bit, so both the work and the memory are logarithmic in k.' },
  },
  teaching: {
    statement: 'Call a positive number lucky when every one of its digits is a 4 or a 7. List all lucky numbers in increasing order: 4, 7, 44, 47, and so on. Given k, return the k-th number of that list as a string.',
    inputFormat: 'k: a positive whole number, the 1-based position in the sorted list of lucky numbers.',
    outputFormat: 'The k-th lucky number, as a string of 4s and 7s.',
    intuition: 'Shorter lucky numbers are always smaller, and inside one length the order is like binary counting with 4 for 0 and 7 for 1. There are 2 + 4 + … + 2^(L-1) = 2^L - 2 numbers shorter than L digits, which is why k + 1 in binary, minus its leading 1, spells the answer.',
    bruteForce: 'Grow the sorted list from 4 and 7 by appending 4 and 7 to each entry in turn, until it has k entries: O(k log k) time and memory.',
    optimal: 'Write k + 1 in binary, drop the leading 1, and map 0 → 4, 1 → 7: O(log k) time and memory.',
    edgeCases: ['k = 1 → "4", the smallest lucky number.', 'k = 2 → "7", the last of length 1.', 'k = 2^L - 2 → all 7s, the last number of its length (k = 6 → "77").', 'Large k gives answers longer than a 64-bit number can hold, so a string is returned.'],
    mistakes: ['Using k instead of k + 1 in binary, which is off by one in every length.', 'Keeping the leading 1 bit as a digit.', 'Returning a number type, which loses digits for large k.'],
    hints: ['How many lucky numbers have exactly 3 digits? How many have at most 3?', 'Within one length, put 4 = 0 and 7 = 1: what order do the numbers come in?'],
    interview: 'Ask whether k is 1-based and whether the answer should be text. Start with the level-by-level generation, then notice the counts are powers of two and turn it into the k + 1 binary trick, O(log k).',
  },
  examples: [
    { name: 'Fifth lucky number', raw: { k: '5' }, why: 'The list starts 4, 7, 44, 47, 74; k + 1 = 6 = 110 in binary, so both the 4 and the 7 branch run: "74".' },
    { name: 'Last of a length', raw: { k: '6' }, why: 'k + 1 = 7 = 111: every bit is 1, so the answer is all 7s, "77".' },
    { name: 'Smallest k', raw: { k: '1' }, why: 'The brute force list already has the answer and never loops; the answer is "4".' },
    { name: 'Second one', raw: { k: '2' }, why: 'k = 2 is the last one-digit lucky number, "7".' },
    { name: 'Into four digits', raw: { k: '19' }, why: 'Fourteen numbers have at most three digits, so the 19th is the 5th four-digit one: 20 = 10100 in binary gives "4744".' },
  ],
  generate(rand) {
    const k = rand() < 0.3 ? randInt(rand, 1, 10) : randInt(rand, 1, MAX);
    return { k: S(k) };
  },
});
