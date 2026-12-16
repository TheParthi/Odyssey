import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface VarintInput {
  /** Unsigned integers up to 2^53 − 1 (JavaScript's exact integer range). */
  readonly values: ReadonlyArray<number>;
}

/** One entry per value: its bytes as two-digit hex, space separated, e.g. "ac 02". */
export type VarintOutput = ReadonlyArray<string>;

export function encode(value: number): number[] {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${String(value)} is not an unsigned safe integer`);
  const bytes: number[] = [];
  let rest = value;
  do {
    const low7 = rest % 128;
    rest = Math.floor(rest / 128);
    bytes.push(rest > 0 ? low7 + 128 : low7);
  } while (rest > 0);
  return bytes;
}

export function solve(input: VarintInput, rec: Recorder): VarintOutput {
  return input.values.map((v) => {
    const bytes = encode(v);
    const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
    rec.step(`${String(v)} → ${hex} (${String(bytes.length)} byte${bytes.length === 1 ? '' : 's'}; groups of 7 bits, lowest first, top bit = "more follows")`, { value: v, bytes });
    return hex;
  });
}

export const p028: BankProblem<VarintInput, VarintOutput> = {
  id: 'sd-028',
  source: { number: 28, title: 'Encode a Protobuf Varint', section: 'Caching', topics: ['gRPC', 'Protobuf', 'Bit Manipulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(28, 'Encode a Protobuf Varint', 'Caching'),
  statement:
    'Encode unsigned integers as base-128 varints, the variable-length format Protocol Buffers uses: split the number into 7-bit groups starting from the lowest, write each group in one byte, ' +
    'and set the byte’s top bit (0x80) on every byte except the last. Return each encoding as space-separated hex bytes.',
  scenario: 'Most ids and counts in an RPC are small. A fixed 8-byte integer wastes 7 bytes on the value 5; a varint uses one byte for anything below 128, which adds up across millions of messages.',
  requirements: ['Lowest 7 bits first (little-endian groups).', 'Continuation bit on all but the last byte.', '0 encodes as one byte 00.', 'Refuse negatives and values beyond 2^53 − 1.'],
  constraints: ['Unsigned only; signed numbers use ZigZag first (an extension).'],
  input: '{ values: number[] }',
  output: 'string[] of hex bytes',
  concepts: ['variable-length integers', 'continuation bits', 'wire efficiency', 'little-endian groups'],
  prerequisites: ['Binary', 'Division and remainder by 128'],
  intuition: 'Spend one bit of every byte to say whether another byte follows, so small numbers need few bytes.',
  algorithm: ['Take value mod 128 as the low group.', 'Divide by 128.', 'If anything is left, set the top bit and continue; else emit the group as is.'],
  pseudocode: ['do:', '  b = v % 128; v = v // 128', '  emit(v > 0 ? b | 0x80 : b)', 'while v > 0'],
  solve,
  code: [
    { src: 'const low7 = rest % 128;', what: 'The lowest 7 bits.', why: 'Each byte carries 7 bits of the number.', how: 'Remainder by 128 rather than `& 0x7f`, because JavaScript bit operators work on 32 bits only.', alternative: 'Use BigInt or bit operators for values below 2^31 — faster, narrower.' },
    { src: 'rest = Math.floor(rest / 128);', what: 'Moves to the next group.', why: 'Shifts the number right by 7 bits.', how: 'Exact for safe integers.' },
    { src: 'bytes.push(rest > 0 ? low7 + 128 : low7);', what: 'Sets the continuation bit when more follows.', why: 'The decoder reads bytes until it finds one with the top bit clear.', how: '+128 sets bit 7, since low7 < 128.' },
    { src: '} while (rest > 0);', what: 'Loops at least once.', why: 'Zero must still produce one byte.', how: 'do…while instead of while.' },
  ],
  sample: { values: [1, 127, 128, 300] },
  cases: [
    { name: 'the classic 300', kind: 'example', input: { values: [300] }, expected: ['ac 02'], why: '300 = 0b10_0101100 → 0x2c|0x80, then 0x02.' },
    { name: 'boundaries of one and two bytes', kind: 'edge', input: { values: [0, 1, 127, 128, 16383, 16384] }, expected: ['00', '01', '7f', '80 01', 'ff 7f', '80 80 01'], why: 'Lengths change at 128 and 16,384.' },
    { name: 'largest 32-bit unsigned', kind: 'edge', input: { values: [4294967295] }, expected: ['ff ff ff ff 0f'], why: 'Five bytes — a case where 32-bit bit tricks overflow.' },
    { name: 'large value costs more than fixed width', kind: 'failure', input: { values: [2 ** 53 - 1] }, expected: ['ff ff ff ff ff ff ff 0f'], why: '8 bytes, no better than a fixed 64-bit field — varints suit small numbers only.' },
  ],
  invalid: [{ name: 'negative', input: { values: [-1] }, error: 'not an unsigned', why: 'Needs ZigZag or 10-byte two’s complement in real protobuf.' }],
  failureScenarios: ['Encoding negative int32 values directly costs 10 bytes in protobuf — why sint32 (ZigZag) exists.', 'A decoder without a length limit can be fed endless continuation bytes.'],
  alternatives: [
    { name: 'Fixed-width integers (fixed32/fixed64)', tradeoff: 'Constant size and faster to decode; larger for small values.' },
    { name: 'ZigZag + varint', tradeoff: 'Small negative numbers stay small; one extra transform.' },
  ],
  complexity: { time: 'O(log₁₂₈ v)', space: 'O(log₁₂₈ v)', note: 'At most 8 bytes for safe integers.' },
  mistakes: ['Putting the high group first.', 'Setting the top bit on the last byte.', 'Using 32-bit bit operators on large values.'],
  hints: ['Write 300 in binary and cut it into 7-bit groups from the right.', 'Which bytes need a "more follows" flag?', 'Emit the lowest group first.'],
  practice: ['Write the decoder and check it round-trips every case.', 'Add ZigZag encoding and encode −1, 1, −64.'],
  assessment: [
    { competency: 'predictive', prompt: 'Encoding of 150?', options: ['96 01', '01 96', '96', '16 01'], answer: 0, why: '150 = 22 + 128·1 → 0x16|0x80 = 0x96, then 0x01.' },
    { competency: 'conceptual', prompt: 'What does the top bit of each byte mean?', answer: 'Whether another byte of the same number follows.', why: 'Continuation bit.' },
  ],
};
