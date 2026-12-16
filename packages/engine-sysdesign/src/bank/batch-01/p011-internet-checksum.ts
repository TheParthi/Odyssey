import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ChecksumInput {
  /** The bytes to protect, each 0–255. */
  readonly bytes: ReadonlyArray<number>;
}

export interface ChecksumOutput {
  readonly checksum: number;
  /** Four hex digits, for comparing with a packet capture. */
  readonly hex: string;
}

export function solve(input: ChecksumInput, rec: Recorder): ChecksumOutput {
  const { bytes } = input;
  if (!bytes.every((b) => Number.isInteger(b) && b >= 0 && b <= 255)) throw new Error('Every byte must be a whole number from 0 to 255');
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const word = ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);
    sum += word;
    sum = (sum & 0xffff) + (sum >>> 16);
    rec.step(`word ${word.toString(16).padStart(4, '0')}${i + 1 >= bytes.length ? ' (odd length: padded with 00)' : ''} → running sum ${sum.toString(16).padStart(4, '0')}`, { i, word, sum });
  }
  const checksum = ~sum & 0xffff;
  rec.step(`Ones' complement of ${sum.toString(16).padStart(4, '0')} is ${checksum.toString(16).padStart(4, '0')}`, { sum, checksum });
  return { checksum, hex: checksum.toString(16).padStart(4, '0') };
}

export const p011: BankProblem<ChecksumInput, ChecksumOutput> = {
  id: 'sd-011',
  source: { number: 11, title: 'Compute the Internet Checksum', section: 'Networking', topics: ['Checksums', 'Networking', 'Bit Manipulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(11, 'Compute the Internet Checksum', 'Networking'),
  statement:
    'Compute the 16-bit Internet checksum (the one IPv4, TCP and UDP headers carry, defined in RFC 1071) of a list of bytes: read them as big-endian 16-bit words (padding an odd final byte with zero), ' +
    'add the words with end-around carry (any carry out of bit 15 is added back in), and return the ones’ complement of the result.',
  scenario: 'A homemade packet generator’s UDP packets are silently dropped by the receiver. Computing the checksum by hand for one captured packet shows whether the generator gets it wrong.',
  requirements: ['Big-endian words: the first byte is the high half.', 'Pad an odd last byte with a zero low half.', 'Fold carries back in so the sum stays 16 bits.', 'Return the complement, masked to 16 bits.'],
  constraints: ['Up to a few thousand bytes.', 'Values outside 0–255 are refused.'],
  input: '{ bytes: number[] }',
  output: '{ checksum: number, hex: "xxxx" }',
  concepts: ['ones’ complement arithmetic', 'end-around carry', 'byte order', 'error detection vs correction'],
  prerequisites: ['Binary and hexadecimal', 'Bit shifts and masks'],
  intuition: 'Ones’ complement addition wraps carries round instead of dropping them, so the sum is the same whatever order the words are added in and whatever the machine’s byte order — which is why a receiver can check it cheaply.',
  algorithm: ['For each pair of bytes form a 16-bit word (high byte first).', 'Add it to the sum; fold any carry above bit 15 back into the low bits.', 'After the last word, invert all 16 bits.'],
  pseudocode: ['sum = 0', 'for each pair (hi, lo): sum += hi << 8 | lo; sum = (sum & 0xffff) + (sum >> 16)', 'return ~sum & 0xffff'],
  solve,
  code: [
    { src: 'const word = ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);', what: 'Builds one 16-bit word.', why: 'The checksum is defined over 16-bit words in network (big-endian) order.', how: 'Shifts the first byte into the high half; a missing second byte reads as 0, which is the padding rule.' },
    { src: 'sum = (sum & 0xffff) + (sum >>> 16);', what: 'End-around carry.', why: 'Ones’ complement addition adds the carry back instead of discarding it.', how: 'Keeps the low 16 bits and adds whatever overflowed; folding after every word keeps the sum below 0x1ffff, so one fold is enough.', alternative: 'Sum everything in a wide integer and fold at the end (RFC 1071 suggests this for speed); the same result, fewer operations.' },
    { src: 'const checksum = ~sum & 0xffff;', what: 'The ones’ complement of the sum.', why: 'Then a receiver summing data plus checksum gets 0xffff when nothing changed.', how: '`~` inverts all 32 bits of a JS number; the mask keeps 16.' },
    { src: "hex: checksum.toString(16).padStart(4, '0')", what: 'Four-digit hex form.', why: 'Packet captures show checksums in hex.', how: 'Pads leading zeros so 0x0a1b reads 0a1b.' },
  ],
  sample: { bytes: [0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7] },
  cases: [
    { name: 'the RFC 1071 worked example', kind: 'example', input: { bytes: [0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7] }, expected: { checksum: 0x220d, hex: '220d' }, why: 'The RFC’s own example sums to ddf2, whose complement is 220d.' },
    { name: 'odd length', kind: 'edge', input: { bytes: [0x12, 0x34, 0x56] }, expected: { checksum: 0x97cb, hex: '97cb' }, why: 'The last byte 56 is padded to 5600; 1234 + 5600 = 6834, whose complement is 97cb.' },
    { name: 'no data', kind: 'edge', input: { bytes: [] }, expected: { checksum: 0xffff, hex: 'ffff' }, why: 'Sum 0, complement all ones.' },
    { name: 'carry wraps around', kind: 'edge', input: { bytes: [0xff, 0xff, 0x00, 0x02] }, expected: { checksum: 0xfffd, hex: 'fffd' }, why: 'ffff + 0002 = 1 0001; folding adds the carry back: 0001 + 1 = 0002, whose complement is fffd.' },
    { name: 'a flipped bit is detected', kind: 'failure', input: { bytes: [0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf6] }, expected: { checksum: 0x220e, hex: '220e' }, why: 'One bit of corruption changes the checksum, so the receiver drops the packet.' },
  ],
  invalid: [{ name: 'value above a byte', input: { bytes: [256] }, error: '0 to 255', why: 'Not a byte.' }],
  failureScenarios: ['Two errors that cancel (one word +1, another −1) leave the checksum unchanged — it is a weak check.', 'Reordered 16-bit words give the same sum, so swapped chunks go undetected.'],
  alternatives: [
    { name: 'CRC-32 (Ethernet)', tradeoff: 'Catches burst errors and reordering far better; more computation, usually done in hardware.' },
    { name: 'Cryptographic hash / MAC', tradeoff: 'Detects deliberate tampering too; much costlier, needed for security rather than noise.' },
  ],
  complexity: { time: 'O(n) for n bytes', space: 'O(1)', note: 'One pass.' },
  mistakes: ['Little-endian word order.', 'Dropping the carry instead of adding it back.', 'Forgetting to mask after `~` in a language with wider integers.', 'Padding an odd byte on the wrong side.'],
  hints: ['Pair the bytes into 16-bit numbers, first byte high.', 'When the sum overflows 16 bits, add the overflow back to the bottom.', 'Finish by flipping every bit.'],
  practice: ['Verify a checksum: sum all words including the checksum field and check you get ffff.', 'Show that adding the words in reverse order gives the same result.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why add the carry back instead of discarding it?', answer: 'That is ones’ complement addition; it makes the sum independent of word order and of byte order, and lets the receiver verify by summing to all ones.', why: 'The defining property.' },
    { competency: 'predictive', prompt: 'Words 0xffff and 0x0001. Folded sum?', options: ['0x0000', '0x0001', '0x10000', '0xffff'], answer: 1, why: '0x10000 folds to 0x0000 + 0x1 = 0x0001.' },
  ],
};
