import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface ShardLoadInput {
  readonly shards: number;
  /** Keys with their (already computed) 32-bit hash and how many requests each receives. */
  readonly keys: ReadonlyArray<{ readonly key: string; readonly hash: number; readonly requests: number }>;
}

export interface ShardLoadOutput {
  readonly keysPerShard: ReadonlyArray<number>;
  readonly requestsPerShard: ReadonlyArray<number>;
  readonly hottestShard: number;
  /** Hottest shard's requests ÷ the mean per shard. 1 is perfectly even. */
  readonly imbalance: number;
  /** The single key with the most requests, and its share of all traffic. */
  readonly hottestKey: { readonly key: string; readonly share: number } | null;
}

export function solve(input: ShardLoadInput, rec: Recorder): ShardLoadOutput {
  const n = input.shards;
  if (!Number.isInteger(n) || n < 1) throw new Error('shards must be a whole number ≥ 1');
  const keysPerShard = Array.from({ length: n }, () => 0);
  const requestsPerShard = Array.from({ length: n }, () => 0);
  let total = 0;
  let hottestKey: { key: string; requests: number } | null = null;
  for (const k of input.keys) {
    if (!Number.isInteger(k.hash) || k.hash < 0 || k.hash > 0xffffffff) throw new Error(`${k.key}: hash must be an unsigned 32-bit integer`);
    if (!(k.requests >= 0)) throw new Error(`${k.key}: requests must not be negative`);
    const shard = k.hash % n;
    keysPerShard[shard] = (keysPerShard[shard] ?? 0) + 1;
    requestsPerShard[shard] = (requestsPerShard[shard] ?? 0) + k.requests;
    total += k.requests;
    if (hottestKey === null || k.requests > hottestKey.requests) hottestKey = { key: k.key, requests: k.requests };
    rec.step(`${k.key}: ${String(k.hash)} mod ${String(n)} = shard ${String(shard)} (+${String(k.requests)} requests)`, { requestsPerShard: [...requestsPerShard] });
  }
  let hottestShard = 0;
  requestsPerShard.forEach((r, i) => { if (r > (requestsPerShard[hottestShard] ?? 0)) hottestShard = i; });
  const mean = total / n;
  const imbalance = mean === 0 ? 1 : (requestsPerShard[hottestShard] ?? 0) / mean;
  rec.step(`Hottest shard ${String(hottestShard)}: ${imbalance.toFixed(2)}× the mean`, { hottestShard, imbalance });
  return { keysPerShard, requestsPerShard, hottestShard, imbalance, hottestKey: hottestKey === null || total === 0 ? null : { key: hottestKey.key, share: hottestKey.requests / total } };
}

const k = (key: string, hash: number, requests: number) => ({ key, hash, requests });

export const p063: BankProblem<ShardLoadInput, ShardLoadOutput> = {
  id: 'sd-063',
  source: { number: 63, title: 'Calculate Hash Shard Load', section: 'Databases', topics: ['Sharding', 'Partitioning', 'Hashing'], difficulty: 'Medium', access: 'free' },
  credit: credit(63, 'Calculate Hash Shard Load', 'Databases'),
  statement:
    'Keys are placed on shard (hash mod N). Each key has a hash (given, 32-bit unsigned) and a request count. Compute keys and requests per shard, the hottest shard (lowest index on a tie), its load relative to the mean (imbalance), and the hottest single key with its share of all requests.',
  scenario: 'A user table is spread evenly over 4 shards by key count, yet one shard runs at 90% CPU. A celebrity account receives a third of all reads: keys are even, load is not.',
  requirements: ['shard = hash mod N.', 'Imbalance = max shard requests ÷ (total ÷ N); 1 when there is no traffic.', 'Ties go to the lower shard index / earlier key.'],
  constraints: ['Hashes are given so answers can be checked by hand.'],
  input: '{ shards, keys: [{ key, hash, requests }] }',
  output: '{ keysPerShard, requestsPerShard, hottestShard, imbalance, hottestKey }',
  concepts: ['hash partitioning', 'key skew vs load skew', 'hot keys', 'imbalance ratio'],
  prerequisites: ['Modulo', 'Problem 5 (consistent hashing)'],
  intuition: 'Hashing spreads keys evenly, not traffic. One very popular key makes its shard hot no matter how good the hash is.',
  algorithm: ['For each key: shard = hash mod N; add the key and its requests.', 'Find the hottest shard and compare with the mean.', 'Find the hottest key.'],
  pseudocode: ['for k in keys: s = k.hash % N; keys[s] += 1; load[s] += k.req', 'hot = argmax(load); imbalance = load[hot] / (sum(load) / N)'],
  solve,
  code: [
    { src: 'const shard = k.hash % n;', what: 'Places the key.', why: 'Hash-mod is the simplest even spread of keys.', how: 'Hashes are non-negative, so the remainder is a valid shard.', alternative: 'Consistent hashing moves far fewer keys when N changes (problem 5).' },
    { src: 'requestsPerShard[shard] = (requestsPerShard[shard] ?? 0) + k.requests;', what: 'Adds the key’s traffic to its shard.', why: 'Load, not key count, is what saturates a shard.', how: 'Weighted by requests.' },
    { src: 'if (hottestKey === null || k.requests > hottestKey.requests)', what: 'Tracks the hottest key.', why: 'A single key with a big share cannot be fixed by re-hashing.', how: 'Strict ">" keeps the first on a tie.' },
    { src: 'const imbalance = mean === 0 ? 1 : (requestsPerShard[hottestShard] ?? 0) / mean;', what: 'How uneven the load is.', why: 'Capacity must be sized for the hottest shard, not the average.', how: 'Ratio to the mean; 1 is perfect.' },
  ],
  sample: { shards: 4, keys: [k('u1', 100, 10), k('u2', 101, 10), k('u3', 102, 10), k('u4', 103, 10), k('celebrity', 104, 120)] },
  cases: [
    { name: 'even keys, uneven load', kind: 'failure', input: { shards: 4, keys: [k('u1', 100, 10), k('u2', 101, 10), k('u3', 102, 10), k('u4', 103, 10), k('celebrity', 104, 120)] }, expected: { keysPerShard: [2, 1, 1, 1], requestsPerShard: [130, 10, 10, 10], hottestShard: 0, imbalance: 130 / 40, hottestKey: { key: 'celebrity', share: 0.75 } }, why: 'One key makes shard 0 carry 3.25× the mean.' },
    { name: 'balanced', kind: 'example', input: { shards: 2, keys: [k('a', 0, 5), k('b', 1, 5), k('c', 2, 5), k('d', 3, 5)] }, expected: { keysPerShard: [2, 2], requestsPerShard: [10, 10], hottestShard: 0, imbalance: 1, hottestKey: { key: 'a', share: 0.25 } }, why: 'Perfect spread.' },
    { name: 'no traffic', kind: 'edge', input: { shards: 3, keys: [k('a', 7, 0)] }, expected: { keysPerShard: [0, 1, 0], requestsPerShard: [0, 0, 0], hottestShard: 0, imbalance: 1, hottestKey: null }, why: 'Defined as balanced.' },
  ],
  invalid: [{ name: 'negative hash', input: { shards: 2, keys: [k('a', -1, 1)] }, error: 'unsigned 32-bit', why: 'Would give a negative shard.' }],
  failureScenarios: ['A hot key overloads one shard regardless of hashing (the failure case).', 'Changing N with hash-mod remaps most keys, causing a migration storm.'],
  alternatives: [
    { name: 'Key splitting / salting', tradeoff: 'Spread a hot key over several sub-keys; reads must gather them.' },
    { name: 'Caching hot keys in front', tradeoff: 'Absorbs read skew; write skew remains.' },
  ],
  complexity: { time: 'O(keys + N)', space: 'O(N)', note: '' },
  mistakes: ['Measuring balance by key count only.', 'Assuming a better hash fixes a hot key.', 'Sizing shards for the mean.'],
  hints: ['Which shard does each key land on?', 'Count requests, not keys.', 'Compare the busiest shard with the average.'],
  practice: ['Salt the celebrity key into 4 sub-keys (hashes 104–107) and recompute.', 'Add a fifth shard and count how many keys move under hash-mod.'],
  assessment: [
    { competency: 'predictive', prompt: '3 shards, hash 10. Shard?', options: ['0', '1', '2', '3'], answer: 1, why: '10 mod 3 = 1.' },
    { competency: 'diagnostic', prompt: 'Shards hold equal row counts but one is saturated. Most likely cause?', answer: 'Load skew: one or a few hot keys on that shard receive a large share of requests.', why: 'Keys vs load.' },
  ],
  equal: approx(1e-9),
};
