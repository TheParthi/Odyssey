import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type KvOp =
  | { readonly t: number; readonly op: 'put'; readonly key: string; readonly value: string; readonly ttl?: number }
  | { readonly t: number; readonly op: 'get'; readonly key: string }
  | { readonly t: number; readonly op: 'cas'; readonly key: string; readonly value: string; readonly expect: number }
  | { readonly t: number; readonly op: 'delete'; readonly key: string };

export interface KvInput { readonly ops: ReadonlyArray<KvOp> }

export function solve(input: KvInput, rec: Recorder): ReadonlyArray<string> {
  const live = new Map<string, { value: string; version: number; expiresAt: number | null }>();
  const lastVersion = new Map<string, number>();
  let lastT = -Infinity;
  const current = (key: string, t: number) => {
    const e = live.get(key);
    if (e !== undefined && e.expiresAt !== null && t >= e.expiresAt) { live.delete(key); return undefined; }
    return e;
  };
  return input.ops.map((o) => {
    if (o.t < lastT) throw new Error('Operations must be in time order');
    lastT = o.t;
    const e = current(o.key, o.t);
    let out: string;
    if (o.op === 'get') out = e === undefined ? 'null' : `${e.value}@v${String(e.version)}`;
    else if (o.op === 'delete') { live.delete(o.key); out = e === undefined ? 'noop' : 'deleted'; }
    else if (o.op === 'cas' && (e?.version ?? 0) !== o.expect) out = `conflict v${String(e?.version ?? 0)}`;
    else {
      const version = (lastVersion.get(o.key) ?? 0) + 1;
      lastVersion.set(o.key, version);
      const expiresAt = o.op === 'put' ? (o.ttl === undefined ? null : o.t + o.ttl) : (e?.expiresAt ?? null);
      live.set(o.key, { value: o.value, version, expiresAt });
      out = o.op === 'put' ? `v${String(version)}` : `ok v${String(version)}`;
    }
    rec.step(`t=${String(o.t)} ${o.op} ${o.key} → ${out}`, { key: o.key, out });
    return out;
  });
}

export const p052: BankProblem<KvInput, ReadonlyArray<string>> = {
  id: 'sd-052',
  source: { number: 52, title: 'Build a Versioned TTL Key-Value Store', section: 'Databases', topics: ['Key Value Stores', 'TTL', 'Compare-and-Set', 'Optimistic Concurrency'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(52, 'Build a Versioned TTL Key-Value Store', 'Databases'),
  statement:
    'Simulate a key-value store where every write gives the key a new version number. put(key, value, ttl?) → "vN" (expires at t + ttl). get → "value@vN" or "null" (a key is gone from its expiry time on). cas(key, value, expect) writes only if the live version equals expect (0 = key absent) → "ok vN" or "conflict vM"; cas keeps the existing expiry. delete → "deleted" or "noop". ' +
    'Versions never repeat for a key, even after expiry or delete.',
  scenario: 'Two pods update the same feature-flag document. Optimistic concurrency with versions stops one silently overwriting the other; TTLs clean up temporary keys.',
  requirements: ['Monotonic per-key versions that survive deletion.', 'Lazy expiry at read/write time.', 'Operations in time order.'],
  constraints: ['Single node; no persistence.'],
  input: '{ ops: [{ t, op, key, value?, ttl?, expect? }] }',
  output: 'string[] — one result per operation',
  concepts: ['optimistic concurrency', 'compare-and-set', 'TTL expiry', 'the ABA problem'],
  prerequisites: ['Problem 79 (fencing)'],
  intuition: 'A version is a promise: “change this only if nobody else has since I read it.” Never reusing versions means an old reader can never be fooled.',
  algorithm: ['Expire lazily.', 'cas: compare live version with expect.', 'Writes take lastVersion + 1.'],
  pseudocode: ['e = live(key) unless expired', 'cas: if (e?.version or 0) != expect: conflict', 'write: v = last[key] + 1'],
  solve,
  code: [
    { src: 'if (e !== undefined && e.expiresAt !== null && t >= e.expiresAt) { live.delete(key); return undefined; }', what: 'Lazy expiry.', why: 'No background sweeper is needed for correctness.', how: 'Checked whenever a key is touched.' },
    { src: "else if (o.op === 'cas' && (e?.version ?? 0) !== o.expect) out = `conflict v${String(e?.version ?? 0)}`;", what: 'Compare-and-set check.', why: 'Rejects writes based on stale reads.', how: 'Absent keys have version 0.' },
    { src: 'const version = (lastVersion.get(o.key) ?? 0) + 1;', what: 'Next version.', why: 'Versions remembered past deletion prevent ABA: an old “v1” can never match a recreated key.', how: 'Per-key counter.', alternative: 'Using a global sequence number (like etcd revisions) gives cross-key ordering too.' },
    { src: "const expiresAt = o.op === 'put' ? (o.ttl === undefined ? null : o.t + o.ttl) : (e?.expiresAt ?? null);", what: 'TTL handling.', why: 'A cas update should not silently extend or remove a lease.', how: 'put sets it; cas keeps it.' },
  ],
  sample: {
    ops: [
      { t: 0, op: 'put', key: 'a', value: 'x', ttl: 10 },
      { t: 1, op: 'get', key: 'a' },
      { t: 2, op: 'cas', key: 'a', value: 'y', expect: 1 },
      { t: 3, op: 'cas', key: 'a', value: 'z', expect: 1 },
      { t: 11, op: 'get', key: 'a' },
      { t: 12, op: 'cas', key: 'a', value: 'w', expect: 0 },
    ],
  },
  cases: [
    {
      name: 'versions, conflict and expiry', kind: 'example',
      input: {
        ops: [
          { t: 0, op: 'put', key: 'a', value: 'x', ttl: 10 },
          { t: 1, op: 'get', key: 'a' },
          { t: 2, op: 'cas', key: 'a', value: 'y', expect: 1 },
          { t: 3, op: 'cas', key: 'a', value: 'z', expect: 1 },
          { t: 11, op: 'get', key: 'a' },
          { t: 12, op: 'cas', key: 'a', value: 'w', expect: 0 },
        ],
      },
      expected: ['v1', 'x@v1', 'ok v2', 'conflict v2', 'null', 'ok v3'],
      why: 'After expiry the key is recreated as v3, never as v1 again.',
    },
    { name: 'missing key', kind: 'edge', input: { ops: [{ t: 0, op: 'get', key: 'q' }, { t: 1, op: 'delete', key: 'q' }] }, expected: ['null', 'noop'], why: 'Nothing there.' },
    { name: 'two writers read the same version', kind: 'failure', input: { ops: [{ t: 0, op: 'put', key: 'cfg', value: 'A' }, { t: 1, op: 'cas', key: 'cfg', value: 'B', expect: 1 }, { t: 2, op: 'cas', key: 'cfg', value: 'C', expect: 1 }] }, expected: ['v1', 'ok v2', 'conflict v2'], why: 'Without CAS, C would silently overwrite B (a lost update); here the second writer must re-read.' },
  ],
  invalid: [{ name: 'time goes backwards', input: { ops: [{ t: 5, op: 'get', key: 'a' }, { t: 1, op: 'get', key: 'a' }] }, error: 'time order', why: 'Expiry depends on time.' }],
  failureScenarios: ['Blind writes lose updates under concurrency (the failure case).', 'Reusing versions after delete lets a stale CAS succeed (ABA).'],
  alternatives: [
    { name: 'Locks', tradeoff: 'No retries; blocking and lock expiry issues.' },
    { name: 'Last-writer-wins', tradeoff: 'Simple; loses updates.' },
  ],
  complexity: { time: 'O(1) per operation', space: 'O(keys ever written)', note: 'lastVersion keeps one counter per key ever seen.' },
  mistakes: ['Resetting versions on delete.', 'Treating expiry as “at t > expiresAt”.', 'Letting cas change the TTL.'],
  hints: ['Is the key still alive at time t?', 'Does the version match?', 'What version comes next?'],
  practice: ['Add a "touch" operation that extends the TTL.', 'Return the remaining TTL from get.'],
  assessment: [
    { competency: 'predictive', prompt: 'put at t=0 ttl 5; get at t=5. Result?', options: ['null', 'value@v1'], answer: 0, why: 'Expires at 5.' },
    { competency: 'conceptual', prompt: 'Why keep counting versions after a delete?', answer: 'So a client holding an old version cannot succeed against a re-created key that happens to reuse that number (ABA).', why: 'ABA.' },
  ],
};
