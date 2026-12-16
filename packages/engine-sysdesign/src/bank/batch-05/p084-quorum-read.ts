import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface QuorumReadInput {
  readonly n: number;
  readonly w: number;
  readonly r: number;
  /** Replica responses in arrival order. */
  readonly responses: ReadonlyArray<{ readonly replica: string; readonly version: number; readonly value: string }>;
}

export interface QuorumReadOutput {
  readonly ok: boolean;
  readonly value: string | null;
  readonly version: number | null;
  /** Replicas among the first r responses that returned an older version: read-repair targets. */
  readonly repair: ReadonlyArray<string>;
  /** True when R + W > N, so every read quorum overlaps every write quorum. */
  readonly overlapGuaranteed: boolean;
}

export function solve(input: QuorumReadInput, rec: Recorder): QuorumReadOutput {
  const { n, w, r } = input;
  for (const [k, v] of [['n', n], ['w', w], ['r', r]] as const) if (!Number.isInteger(v) || v < 1) throw new Error(`${k} must be a whole number ≥ 1`);
  if (w > n || r > n) throw new Error('w and r cannot exceed n');
  const overlapGuaranteed = r + w > n;
  rec.step(`R + W = ${String(r + w)} ${overlapGuaranteed ? '>' : '≤'} N = ${String(n)}: ${overlapGuaranteed ? 'every read meets the latest write' : 'a read can miss the latest write'}`, { overlapGuaranteed });
  if (input.responses.length < r) {
    rec.step(`Only ${String(input.responses.length)} of ${String(r)} responses: the read fails`, {});
    return { ok: false, value: null, version: null, repair: [], overlapGuaranteed };
  }
  const used = input.responses.slice(0, r);
  let best = used[0];
  for (const x of used) if (best === undefined || x.version > best.version) best = x;
  if (best === undefined) throw new Error('r must be at least 1');
  const newest = best;
  const repair = used.filter((x) => x.version < newest.version).map((x) => x.replica);
  rec.step(`Newest of the first ${String(r)}: version ${String(newest.version)} from ${newest.replica}; repair [${repair.join(', ')}]`, { version: newest.version, repair });
  return { ok: true, value: newest.value, version: newest.version, repair, overlapGuaranteed };
}

const sample: QuorumReadInput = {
  n: 3, w: 2, r: 2,
  responses: [{ replica: 'a', version: 4, value: 'x' }, { replica: 'b', version: 5, value: 'y' }, { replica: 'c', version: 5, value: 'y' }],
};

export const p084: BankProblem<QuorumReadInput, QuorumReadOutput> = {
  id: 'sd-084',
  source: { number: 84, title: 'Resolve a Quorum Read', section: 'Distributed System Concepts', topics: ['Quorums', 'Consensus', 'Distributed Systems'], difficulty: 'Medium', access: 'free' },
  credit: credit(84, 'Resolve a Quorum Read', 'Distributed System Concepts'),
  statement:
    'Data has N replicas; writes wait for W acknowledgements and reads for R responses. Use the first R responses in arrival order: return the value with the highest version, the replicas among them holding an older version (to repair), and whether R + W > N. ' +
    'With fewer than R responses the read fails (ok false).',
  scenario: 'A key-value store with N = 3 lets the operator tune W and R per table. A shopping cart uses W = 2, R = 2; a view counter uses W = 1, R = 1 and accepts stale reads.',
  requirements: ['Highest version wins among the first R.', 'Older replicas in that set are listed for repair.', 'W and R between 1 and N.'],
  constraints: ['Versions are assumed totally ordered (no concurrent siblings).'],
  input: '{ n, w, r, responses: [{ replica, version, value }] }',
  output: '{ ok, value, version, repair[], overlapGuaranteed }',
  concepts: ['quorum intersection', 'tunable consistency', 'read repair', 'latency of waiting for R'],
  prerequisites: ['Problem 83 (majorities)'],
  intuition: 'If R + W > N, any R replicas include at least one that saw the latest write, so the highest version you see is the latest.',
  algorithm: ['Validate N, W, R.', 'Fail if fewer than R responses.', 'Take the first R; pick the highest version; list older ones.'],
  pseudocode: ['if len(resp) < r: fail', 'used = resp[:r]; best = max(used by version)', 'repair = [x for x in used if x.version < best.version]'],
  solve,
  code: [
    { src: 'const overlapGuaranteed = r + w > n;', what: 'The quorum condition.', why: 'Only then must every read set intersect every write set.', how: 'Strictly greater.' },
    { src: 'if (input.responses.length < r) {', what: 'Not enough replicas answered.', why: 'Returning fewer than R would break the guarantee.', how: 'The read fails instead.' },
    { src: 'for (const x of used) if (best === undefined || x.version > best.version) best = x;', what: 'Newest among the first R.', why: 'The latest write carries the highest version.', how: 'First seen wins a tie.' },
    { src: 'const repair = used.filter((x) => x.version < newest.version).map((x) => x.replica);', what: 'Stale replicas.', why: 'Read repair writes the newest value back so they converge.', how: 'Only among responses actually used.', alternative: 'Anti-entropy with Merkle trees repairs replicas that are never read.' },
  ],
  sample,
  cases: [
    { name: 'majority read', kind: 'example', input: sample, expected: { ok: true, value: 'y', version: 5, repair: ['a'], overlapGuaranteed: true }, why: 'a is behind and gets repaired.' },
    { name: 'R = W = 1 reads stale data', kind: 'failure', input: { n: 3, w: 1, r: 1, responses: [{ replica: 'a', version: 4, value: 'x' }, { replica: 'b', version: 5, value: 'y' }] }, expected: { ok: true, value: 'x', version: 4, repair: [], overlapGuaranteed: false }, why: 'Fast, but the only replica asked missed the write.' },
    { name: 'too few responses', kind: 'edge', input: { n: 3, w: 2, r: 2, responses: [{ replica: 'c', version: 5, value: 'y' }] }, expected: { ok: false, value: null, version: null, repair: [], overlapGuaranteed: true }, why: 'Two replicas are unreachable.' },
  ],
  invalid: [{ name: 'R bigger than N', input: { n: 3, w: 2, r: 4, responses: [] }, error: 'cannot exceed n', why: 'Not enough replicas exist.' }],
  failureScenarios: ['Sloppy quorums (writing to stand-in nodes) break the overlap guarantee during failures.', 'Concurrent writes with independent versions need conflict resolution, not “highest wins”.'],
  alternatives: [
    { name: 'Leader-based reads', tradeoff: 'One round trip to a leader; the leader is a hotspot.' },
    { name: 'R = 1, W = N', tradeoff: 'Fast reads; any replica down blocks writes.' },
  ],
  complexity: { time: 'O(R)', space: 'O(R)', note: 'Latency is that of the R-th fastest replica.' },
  mistakes: ['Using R + W ≥ N.', 'Returning the first response instead of the newest.', 'Repairing replicas whose response was not used.'],
  hints: ['When must a read set meet a write set?', 'Which response is newest?', 'Who is behind?'],
  practice: ['List all (W, R) pairs for N = 5 that guarantee overlap.', 'Pick W, R for a write-heavy table.'],
  assessment: [
    { competency: 'predictive', prompt: 'N = 5, W = 3. Smallest R that guarantees overlap?', options: ['2', '3', '1'], answer: 1, why: '3 + R > 5 needs R > 2, so R = 3.' },
    { competency: 'conceptual', prompt: 'Why does R + W > N guarantee a fresh read?', answer: 'Any R replicas and any W replicas must share at least one replica, and that one has the latest write.', why: 'Pigeonhole.' },
  ],
};
