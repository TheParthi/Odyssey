import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TsInput {
  /** Sample times in seconds, non-decreasing integers. */
  readonly timestamps: ReadonlyArray<number>;
}

export interface TsOutput {
  readonly first: number | null;
  readonly firstDelta: number | null;
  /** Delta-of-delta for every later sample. */
  readonly deltaOfDeltas: ReadonlyArray<number>;
  /** How many of them are zero — each would cost a single bit in a Gorilla-style encoder. */
  readonly zeros: number;
}

export function encode(ts: ReadonlyArray<number>, rec: Recorder): TsOutput {
  for (let i = 0; i < ts.length; i++) {
    if (!Number.isInteger(ts[i])) throw new Error('timestamps must be whole seconds');
    if (i > 0 && (ts[i] ?? 0) < (ts[i - 1] ?? 0)) throw new Error('timestamps must not go backwards');
  }
  const first = ts[0] ?? null;
  if (first === null) return { first: null, firstDelta: null, deltaOfDeltas: [], zeros: 0 };
  const second = ts[1];
  const firstDelta = second === undefined ? null : second - first;
  const dods: number[] = [];
  for (let i = 2; i < ts.length; i++) {
    const delta = (ts[i] ?? 0) - (ts[i - 1] ?? 0);
    const prevDelta = (ts[i - 1] ?? 0) - (ts[i - 2] ?? 0);
    dods.push(delta - prevDelta);
    rec.step(`t[${String(i)}] = ${String(ts[i])}: delta ${String(delta)}, previous delta ${String(prevDelta)} → store ${String(delta - prevDelta)}`, { i, delta, dod: delta - prevDelta });
  }
  const zeros = dods.filter((d) => d === 0).length;
  rec.step(`Stored: first ${String(first)}, first delta ${String(firstDelta)}, ${String(dods.length)} delta-of-deltas of which ${String(zeros)} are 0`, { zeros });
  return { first, firstDelta, deltaOfDeltas: dods, zeros };
}

/** The inverse, so the encoding can be checked by round trip. */
export function decode(e: TsOutput): number[] {
  if (e.first === null) return [];
  const out = [e.first];
  if (e.firstDelta === null) return out;
  let delta = e.firstDelta;
  out.push(e.first + delta);
  for (const d of e.deltaOfDeltas) { delta += d; out.push((out.at(-1) ?? 0) + delta); }
  return out;
}

export const solve = (input: TsInput, rec: Recorder): TsOutput => encode(input.timestamps, rec);

export const p048: BankProblem<TsInput, TsOutput> = {
  id: 'sd-048',
  source: { number: 48, title: 'Encode Time-Series Timestamps', section: 'Databases', topics: ['Time Series', 'Compression', 'Arrays'], difficulty: 'Medium', access: 'free' },
  credit: credit(48, 'Encode Time-Series Timestamps', 'Databases'),
  statement:
    'Compress a list of non-decreasing integer timestamps with delta-of-delta encoding: keep the first timestamp, the first difference, and then for each later sample the change in difference (delta − previous delta). ' +
    'Return those, and how many delta-of-deltas are zero. A decoder must be able to rebuild the exact list.',
  scenario: 'A metrics agent sends a sample every 10 seconds from 100,000 servers. Storing each 8-byte timestamp is mostly waste: the gaps are nearly always exactly 10, so the change in gap is nearly always 0.',
  requirements: ['Lossless: decode(encode(x)) = x.', 'Handle 0, 1 and 2 samples.', 'Refuse decreasing or fractional timestamps.'],
  constraints: ['Bit-level packing is described, not implemented.'],
  input: '{ timestamps: number[] }',
  output: '{ first, firstDelta, deltaOfDeltas, zeros }',
  concepts: ['delta encoding', 'delta-of-delta (Gorilla)', 'regular sampling', 'lossless compression'],
  prerequisites: ['Problem 58 (run-length encoding)'],
  intuition: 'Regular data has a predictable next value. Store only how wrong the prediction was — usually nothing.',
  algorithm: ['Keep t0 and d1 = t1 − t0.', 'For i ≥ 2: d = ti − ti−1; store d − previous d.', 'Count zeros.'],
  pseudocode: ['out = [t0, t1 - t0]', 'for i in 2..n-1: out.append((t[i] - t[i-1]) - (t[i-1] - t[i-2]))'],
  solve,
  code: [
    { src: 'const firstDelta = second === undefined ? null : second - first;', what: 'The first gap.', why: 'It sets the expected spacing.', how: 'null when there is only one sample.' },
    { src: 'dods.push(delta - prevDelta);', what: 'Stores the surprise.', why: 'For regular sampling it is 0, which compresses to almost nothing.', how: 'Difference of consecutive differences.', alternative: 'Plain delta encoding stores 10, 10, 10 … — smaller than timestamps, but not zero.' },
    { src: 'const zeros = dods.filter((d) => d === 0).length;', what: 'Counts perfectly regular samples.', why: 'In a Gorilla-style encoder each costs one bit, so this predicts the compression.', how: 'Simple count.' },
    { src: 'for (const d of e.deltaOfDeltas) { delta += d; out.push((out.at(-1) ?? 0) + delta); }', what: 'The decoder.', why: 'Proves the encoding loses nothing.', how: 'Rebuilds each delta, then each timestamp.' },
  ],
  sample: { timestamps: [1000, 1010, 1020, 1030, 1041, 1050] },
  cases: [
    { name: 'regular with one jitter', kind: 'example', input: { timestamps: [1000, 1010, 1020, 1030, 1041, 1050] }, expected: { first: 1000, firstDelta: 10, deltaOfDeltas: [0, 0, 1, -2], zeros: 2 }, why: 'The late sample at 1041 shows up as +1 then −2.' },
    { name: 'two samples', kind: 'edge', input: { timestamps: [5, 9] }, expected: { first: 5, firstDelta: 4, deltaOfDeltas: [], zeros: 0 }, why: 'Nothing beyond the first delta.' },
    { name: 'empty', kind: 'edge', input: { timestamps: [] }, expected: { first: null, firstDelta: null, deltaOfDeltas: [], zeros: 0 }, why: 'Nothing to encode.' },
    { name: 'irregular events compress poorly', kind: 'failure', input: { timestamps: [0, 3, 11, 12, 30] }, expected: { first: 0, firstDelta: 3, deltaOfDeltas: [5, -7, 17], zeros: 0 }, why: 'Event logs are not regular; delta-of-delta gains little.' },
  ],
  invalid: [{ name: 'going backwards', input: { timestamps: [10, 5] }, error: 'backwards', why: 'Breaks the encoding’s assumption.' }],
  failureScenarios: ['One corrupt value breaks every value decoded after it — encoders restart in blocks so damage is contained.', 'Irregular data (see failure case) gains little.'],
  alternatives: [
    { name: 'Plain delta + varint (problem 28)', tradeoff: 'Simpler; small but non-zero for regular data.' },
    { name: 'General-purpose compression (zstd)', tradeoff: 'No domain knowledge needed; less effective and not random-access.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', note: '' },
  mistakes: ['Storing deltas but calling them delta-of-deltas.', 'Off-by-one at the start of the list.', 'Allowing decreasing timestamps.'],
  hints: ['What is the gap between samples?', 'How does the gap change?', 'What do you need to start decoding?'],
  practice: ['Decode the example by hand.', 'Estimate bits per timestamp if 0 costs 1 bit and anything in −63..64 costs 9 bits.'],
  assessment: [
    { competency: 'predictive', prompt: 'Timestamps 0, 5, 10, 16. Delta-of-deltas?', options: ['[0, 1]', '[5, 5, 6]', '[0, 6]', '[1]'], answer: 0, why: 'Deltas 5, 5, 6 → changes 0, 1.' },
    { competency: 'conceptual', prompt: 'Why does this work so well for metrics?', answer: 'Metrics are sampled at a fixed interval, so the gap barely changes and most delta-of-deltas are zero.', why: 'Data regularity.' },
  ],
};
