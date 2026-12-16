import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface XorInput {
  /** Data blocks of equal length; exactly one is missing (null). */
  readonly blocks: ReadonlyArray<ReadonlyArray<number> | null>;
  /** The parity block: XOR of all data blocks. */
  readonly parity: ReadonlyArray<number>;
}

export function solve(input: XorInput, rec: Recorder): ReadonlyArray<number> {
  const missing = input.blocks.flatMap((b, i) => (b === null ? [i] : []));
  if (missing.length !== 1) throw new Error(`XOR parity can rebuild exactly one missing block; ${String(missing.length)} are missing`);
  const len = input.parity.length;
  for (const b of [...input.blocks, input.parity]) {
    if (b !== null && (b.length !== len || !b.every((x) => Number.isInteger(x) && x >= 0 && x <= 255))) throw new Error('Blocks must be byte arrays of equal length');
  }
  const out = [...input.parity];
  input.blocks.forEach((b, i) => {
    if (b === null) return;
    for (let j = 0; j < len; j++) out[j] = (out[j] ?? 0) ^ (b[j] ?? 0);
    rec.step(`XOR in block ${String(i)} → [${out.map((x) => x.toString(16).padStart(2, '0')).join(' ')}]`, { i, out: [...out] });
  });
  rec.step(`What is left is block ${String(missing[0])}`, { recovered: out });
  return out;
}

export const p073: BankProblem<XorInput, ReadonlyArray<number>> = {
  id: 'sd-073',
  source: { number: 73, title: 'Recover a Missing XOR Block', section: 'Storage Systems', topics: ['Erasure Coding', 'Storage', 'Bit Manipulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(73, 'Recover a Missing XOR Block', 'Storage Systems'),
  statement:
    'A stripe stores k data blocks plus one parity block equal to the byte-wise XOR of all data blocks. One data block is lost. Rebuild it by XOR-ing the parity block with every surviving data block. Refuse zero or several missing blocks and blocks of different lengths.',
  scenario: 'A disk in a RAID-5 style array dies. Its data is rebuilt onto a spare by reading the other disks in the stripe and XOR-ing, with no copy of the lost disk anywhere.',
  requirements: ['Byte-wise XOR.', 'Exactly one missing block.', 'Equal block lengths.'],
  constraints: ['Single parity: a second loss is unrecoverable (see problem 74).'],
  input: '{ blocks: (byte[] | null)[], parity: byte[] }',
  output: 'byte[] — the missing block',
  concepts: ['parity', 'XOR properties (a ^ a = 0)', 'erasure coding', 'rebuild cost'],
  prerequisites: ['Bitwise XOR'],
  intuition: 'XOR is its own inverse: XOR the parity with everything you still have and the only thing left is what you lost.',
  algorithm: ['Start from the parity.', 'XOR in each surviving block.', 'The result is the missing block.'],
  pseudocode: ['out = parity', 'for b in blocks if b present: out ^= b', 'return out'],
  solve,
  code: [
    { src: 'if (missing.length !== 1) throw new Error', what: 'Checks exactly one block is missing.', why: 'One parity block carries one block’s worth of information.', how: 'Counts null entries.' },
    { src: 'const len = input.parity.length;', what: 'Takes the stripe’s block length from the parity.', why: 'Every block in a stripe must be the same size for byte-wise XOR to line up.', how: 'The loop after it rejects any block of another length.' },
    { src: 'const out = [...input.parity];', what: 'Starts from parity.', why: 'Parity is the XOR of everything, including the lost block.', how: 'A copy, so the input is not changed.' },
    { src: 'out[j] = (out[j] ?? 0) ^ (b[j] ?? 0);', what: 'Removes a surviving block’s contribution.', why: 'x ^ x = 0, so each surviving block cancels itself out of the parity.', how: 'Byte by byte.', alternative: 'Reed–Solomon codes generalise this to m parity blocks surviving m losses.' },
  ],
  sample: { blocks: [[0x12, 0x34], null, [0xff, 0x00]], parity: [0x12 ^ 0xab ^ 0xff, 0x34 ^ 0xcd ^ 0x00] },
  cases: [
    { name: 'middle block lost', kind: 'example', input: { blocks: [[0x12, 0x34], null, [0xff, 0x00]], parity: [0x12 ^ 0xab ^ 0xff, 0x34 ^ 0xcd ^ 0x00] }, expected: [0xab, 0xcd], why: 'Recovers ab cd.' },
    { name: 'only one data block', kind: 'edge', input: { blocks: [null], parity: [7, 9] }, expected: [7, 9], why: 'Parity of one block is the block (mirroring).' },
    { name: 'lost block was all zeros', kind: 'edge', input: { blocks: [[1, 2], null], parity: [1, 2] }, expected: [0, 0], why: 'Zeros are data too.' },
    { name: 'a surviving block is silently corrupted', kind: 'failure', input: { blocks: [[0x13, 0x34], null, [0xff, 0x00]], parity: [0x12 ^ 0xab ^ 0xff, 0x34 ^ 0xcd ^ 0x00] }, expected: [0xaa, 0xcd], why: 'One flipped bit in block 0 (0x12 → 0x13) flips the same bit in the rebuilt block: ab becomes aa, and XOR cannot notice.' },
  ],
  invalid: [
    { name: 'two blocks lost', input: { blocks: [null, null, [1]], parity: [1] }, error: 'exactly one', why: 'Single parity cannot recover two.' },
    { name: 'length mismatch', input: { blocks: [[1, 2], null], parity: [1] }, error: 'equal length', why: 'Stripe corruption.' },
  ],
  failureScenarios: ['A second disk failing during the rebuild loses data — long rebuilds of large disks make this likely.', 'Silent corruption in a surviving block is copied into the rebuilt block; checksums are needed to catch it.'],
  alternatives: [
    { name: 'Mirroring', tradeoff: '2× storage, trivial rebuild.' },
    { name: 'Reed–Solomon (k, m)', tradeoff: 'Survives m losses at (k+m)/k overhead; heavier maths.' },
  ],
  complexity: { time: 'O(k × block size)', space: 'O(block size)', note: 'A rebuild reads every surviving block.' },
  mistakes: ['Forgetting to include parity.', 'XOR-ing the missing slot as zeros by accident is harmless — but treating "zeros" as "missing" is not.', 'Assuming two losses can be recovered.'],
  hints: ['What is x ^ x?', 'What is the parity made of?', 'Remove what you have from it.'],
  practice: ['Compute the parity for three blocks by hand.', 'Show why two missing blocks cannot be separated.'],
  assessment: [
    { competency: 'predictive', prompt: 'Blocks 0x0f, ?, 0xf0; parity 0x33. Missing?', options: ['0xcc', '0x33', '0xff', '0x00'], answer: 0, why: '0x33 ^ 0x0f ^ 0xf0 = 0xcc.' },
    { competency: 'conceptual', prompt: 'Why does a rebuild read every other disk?', answer: 'The lost block can only be derived from the parity combined with every surviving data block.', why: 'Rebuild cost.' },
  ],
};
