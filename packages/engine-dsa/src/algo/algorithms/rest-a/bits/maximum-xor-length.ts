import { word } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the length of the longest stretch of s whose bits XOR to 1, or 0 if there is none',
  's',
  'A plain function; the bit string is read left to right, never changed.',
  'Parity questions on streams: the longest window with an odd number of events.',
);

const range = (a: number, b: number): number[] => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, k) => a + k));

export const maximumXorLength = problem<In, number>({
  id: 'maximum-xor-length',
  title: 'Maximum XOR Length',
  source: restCredit(972, 'Maximum XOR Length', [tufPage('maximum-xor-length', 'Maximum XOR Length')]),
  family: 'bits',
  catalogueIds: ['t0972'],
  fields: [{ name: 's', label: 'Bit string s', hint: 'Only the characters 0 and 1, from 1 to 12 of them.' }],
  limits: 's has 1–12 characters, each 0 or 1. (The original allows up to 100,000; twelve keeps every window visible.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 12, alphabet: /^[01]+$/, describe: 'the characters 0 and 1' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const ones = [...s].flatMap((c, k) => (c === '1' ? [k] : []));
    if (ones.length === 0) return 0;
    if (ones.length % 2 === 1) return s.length;
    const first = ones[0] ?? 0;
    const last = ones[ones.length - 1] ?? 0;
    return s.length - Math.min(first + 1, s.length - last);
  },
  format: (o) => S(o),
  pic(v, input) {
    const r = typeof v['r'] === 'number' ? v['r'] : null;
    const l = typeof v['l'] === 'number' ? v['l'] : null;
    if (l !== null) {
      return textViz([{ label: 's', text: input.s, hot: r === null || r >= input.s.length ? [] : [r], done: r === null ? [] : range(l, Math.min(r, input.s.length - 1)) }], 'the window l..r being XORed');
    }
    return textViz([{ label: 's', text: input.s, hot: r === null || r >= input.s.length ? [] : [r], done: r === null ? [] : range(0, Math.min(r, input.s.length - 1)) }], 'prefix read so far');
  },
  brute: {
    name: 'XOR every window',
    idea: 'Fix a left end l, then grow the right end r one bit at a time, keeping the XOR of s[l..r] as you go. Whenever it is 1, the window length r - l + 1 is a candidate. About n²/2 windows in all.',
    watch: ['l', 'r', 'x', 'best'],
    listing: `function solve({ s }) {
  let best = 0;
  for (let l = 0; l < s.length; l++) {
    let x = 0;
    for (let r = l; r < s.length; r++) {
      x = x ^ Number(s[r]);
      if (x === 1 && r - l + 1 > best) {
        best = r - l + 1;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no window XORs to 1.', 'A string of only zeros has no window with XOR 1, and 0 is reported then.', 'Any real window has length at least 1, so it replaces 0.', 'Starting at -1 would need a special case for the all-zero string.', 'A running maximum with a neutral start.'),
      N(3, 'Picks the left end l of the window.', 'Every position may start the longest window.', 'l runs over every index.', 'Only l = 0 and l just past the first 1 can matter, which the oracle uses.', 'The outer loop of an all-windows search.'),
      N(4, 'Resets the running XOR x for the new left end.', 'An empty window has XOR 0.', 'x restarts at 0 before r moves.', 'Recomputing the XOR of each window from scratch would add another loop.', 'Restarting an accumulator per window start.'),
      N(5, 'Extends the right end r from l to the last index.', 'Each r makes the window s[l..r] one bit longer.', 'r starts at l so the one-bit window is tried too.', 'Starting r at l + 1 would skip one-bit windows like "1".', 'Growing windows from a fixed start.'),
      N(6, 'Folds the new bit into the running XOR.', 'XOR of a window equals the XOR of the shorter window with the new bit.', 'Number turns the character into 0 or 1; ^ is bitwise XOR.', 'x = (x + Number(s[r])) % 2 is the same for single bits.', 'Keeping a running XOR (parity).'),
      N(7, 'Checks whether this window XORs to 1 and is longer than the best.', 'Only XOR 1 windows count, and only a longer one improves the answer.', 'The window length is r - l + 1.', 'Checking x === 1 alone and then Math.max does the same in two steps.', 'Filtering candidates and keeping the best.'),
      N(8, 'Records this window length as the best.', 'It is the longest XOR-1 window seen so far.', 'A plain assignment.', 'Storing l and r too would let you print the window.', 'Updating a running maximum.'),
      N(12, 'Returns the longest length found.', 'Every window has been tried.', 'best is still 0 if the string had no 1 at all.', 'Returning the window itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit n(n + 1)/2 windows with constant work each; only four numbers are kept.' },
  },
  optimal: {
    name: 'Prefix parity, earliest opposite',
    idea: 'Let p be the XOR of the first r + 1 bits. A window ending at r has XOR 1 exactly when it starts right after a prefix of the opposite parity, so keep the earliest prefix length for each parity and measure from it.',
    watch: ['r', 'p', 'first', 'best'],
    listing: `function solve({ s }) {
  const first = [0, -1];
  let p = 0;
  let best = 0;
  for (let r = 0; r < s.length; r++) {
    p = p ^ Number(s[r]);
    if (first[p] === -1) {
      first[p] = r + 1;
    }
    if (first[1 - p] !== -1) {
      best = Math.max(best, r + 1 - first[1 - p]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Records the shortest prefix length seen for each parity.', 'The longest window ending at r starts after the shortest prefix with the opposite parity.', 'first[0] = 0 because the empty prefix has parity 0; first[1] = -1 means "not seen yet".', 'A map from parity to index does the same with more ceremony.', 'Prefix-sum style "earliest index with this key" tables.'),
      N(3, 'Starts the running parity p at 0.', 'The empty prefix has XOR 0.', 'p will always be the XOR of s[0..r].', 'Counting ones and taking % 2 gives the same parity.', 'Running prefix XOR.'),
      N(4, 'Starts best at 0.', 'If no window XORs to 1 the answer stays 0.', 'Any found window has length at least 1.', 'Using -1 would need converting at the end.', 'A running maximum with a neutral start.'),
      N(5, 'Moves the right end r across the string once.', 'Each r is the end of some candidate window.', 'One pass from left to right.', 'Scanning from the right with suffix parity is the mirror image.', 'Single-pass prefix techniques.'),
      N(6, 'Adds bit r into the prefix parity p.', 'p is now the XOR of the prefix of length r + 1.', 'Number(s[r]) is 0 or 1; ^ flips p when the bit is 1.', 'p = (p + bit) % 2 would also work.', 'Updating a running XOR.'),
      N(7, 'Checks whether this parity is being seen for the first time.', 'Only the earliest prefix of each parity is useful: it gives the longest window later.', 'first[p] is -1 only before the first time.', 'Overwriting every time would keep the latest prefix and give the shortest windows.', 'Recording first occurrences.'),
      N(8, 'Stores r + 1 as the earliest prefix length with parity p.', 'A window starting at index r + 1 later on will be measured from here.', 'The prefix length is r + 1 because it covers s[0..r].', 'Storing r instead mixes up prefix lengths and indices by one.', 'Recording first occurrences.'),
      N(10, 'Checks whether some earlier prefix has the opposite parity.', 'Only then can a window ending at r have XOR 1.', '1 - p is the other parity; -1 means none seen yet.', 'A boolean array "seen" plus the index array would be two tables for one job.', 'Looking up a complement key.'),
      N(11, 'Updates best with the window that starts after that earliest opposite prefix.', 'Its XOR is p XOR (1 - p) = 1 and it is the longest such window ending at r.', 'Its length is (r + 1) minus the prefix length first[1 - p].', 'Taking the latest opposite prefix would give the shortest window instead.', 'Prefix difference = window value.'),
      N(14, 'Returns the longest length found.', 'Every right end has been tried with its best start.', 'best is 0 if no 1 was ever read.', 'Returning n immediately when the total parity is 1 is a valid shortcut.', 'The end of a one-pass prefix scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the string with constant work per bit; the table has only two entries.' },
  },
  teaching: {
    statement: 'You are given a string of 0s and 1s. The XOR of a stretch of consecutive characters is 1 exactly when that stretch contains an odd number of 1s. Find the length of the longest stretch whose XOR is 1. If the string has no 1 at all, report 0.',
    inputFormat: 's: a string of the characters 0 and 1.',
    outputFormat: 'One number: the length of the longest contiguous stretch with XOR 1, or 0.',
    intuition: 'XOR of single bits is just parity: odd number of 1s gives 1. The XOR of s[l..r] is prefix(r + 1) XOR prefix(l), so a window has XOR 1 exactly when its two bounding prefixes have different parity. To make it long, start after the earliest prefix of the other parity.',
    bruteForce: 'Fix every left end and grow the right end, keeping a running XOR; record the longest window with XOR 1. O(n²) time, O(1) memory.',
    optimal: 'Keep the running prefix parity and the earliest prefix length for parity 0 and for parity 1. At each r, the window starting after the earliest prefix of the opposite parity is the longest one ending at r with XOR 1. O(n) time, O(1) memory.',
    edgeCases: ['A single character: "1" gives 1, "0" gives 0.', 'No 1 at all → no window has XOR 1; the answer is 0 (the original page does not say, so this is Odyssey\'s choice).', 'An odd number of 1s in total → the whole string works, answer n.', 'An even number of 1s → drop a short piece from one end that removes exactly one 1.'],
    mistakes: ['Confusing substring (contiguous) with subsequence (any picked characters).', 'Storing the latest prefix of each parity instead of the earliest, which finds short windows.', 'Off-by-one between prefix lengths and indices: the window after prefix length k starts at index k.'],
    hints: ['When is the XOR of a run of 0s and 1s equal to 1?', 'If the whole string has an even number of 1s, what is the least you must cut off from an end?'],
    interview: 'Clarify substring versus subsequence and what to return when there is no 1. The prefix-parity table generalises to "longest subarray with XOR k"; the closed-form "cut up to the first or after the last 1" is a neat follow-up.',
  },
  examples: [
    { name: 'Even number of 1s', raw: { s: '0110110' }, why: 'The whole string has four 1s (XOR 0), so a piece holding one 1 must be cut off one end: the answer is 5.' },
    { name: 'Odd number of 1s', raw: { s: '10011' }, why: 'Three 1s in total, so the whole string already has XOR 1: the answer is 5.' },
    { name: 'No 1 at all', raw: { s: '0000' }, why: 'No window can have XOR 1, so the answer is 0.' },
    { name: 'Smallest input', raw: { s: '1' }, why: 'n = 1: the single bit is itself a window with XOR 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const bias = rand() < 0.2 ? 0.05 : 0.5;
    let s = '';
    for (let k = 0; k < n; k++) s += rand() < bias ? '1' : '0';
    return { s };
  },
});
