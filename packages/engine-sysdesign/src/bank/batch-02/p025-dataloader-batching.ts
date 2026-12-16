import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface LoaderInput {
  /** Keys requested by resolvers, grouped by event-loop tick. */
  readonly ticks: ReadonlyArray<ReadonlyArray<string>>;
  readonly maxBatchSize: number;
  /** Whether results are remembered across ticks (a per-request cache). */
  readonly cache: boolean;
}

export interface LoaderOutput {
  /** Each backend call and the keys it fetched, in order. */
  readonly batches: ReadonlyArray<ReadonlyArray<string>>;
  /** Keys requested in total, to compare with the calls made. */
  readonly requested: number;
}

export function solve(input: LoaderInput, rec: Recorder): LoaderOutput {
  if (!Number.isInteger(input.maxBatchSize) || input.maxBatchSize < 1) throw new Error('maxBatchSize must be a whole number ≥ 1');
  const known = new Set<string>();
  const batches: string[][] = [];
  let requested = 0;
  input.ticks.forEach((tick, t) => {
    requested += tick.length;
    const pending: string[] = [];
    for (const key of tick) if (!pending.includes(key) && !(input.cache && known.has(key))) pending.push(key);
    for (let i = 0; i < pending.length; i += input.maxBatchSize) batches.push(pending.slice(i, i + input.maxBatchSize));
    if (input.cache) for (const key of pending) known.add(key);
    rec.step(`tick ${String(t)}: ${String(tick.length)} loads → ${String(pending.length)} distinct uncached → ${String(Math.ceil(pending.length / input.maxBatchSize))} call(s)`, { tick: t, pending, calls: batches.length });
  });
  return { batches, requested };
}

export const p025: BankProblem<LoaderInput, LoaderOutput> = {
  id: 'sd-025',
  source: { number: 25, title: 'Batch GraphQL DataLoader Keys', section: 'API Fundamentals', topics: ['GraphQL', 'Batching', 'Caching'], difficulty: 'Medium', access: 'free' },
  credit: credit(25, 'Batch GraphQL DataLoader Keys', 'API Fundamentals'),
  statement:
    'GraphQL resolvers call load(key) one at a time. A batching loader collects every key requested in the same tick, removes duplicates (keeping first-request order) and, if caching is on, keys already fetched in earlier ticks, ' +
    'then fetches them in calls of at most maxBatchSize keys. Given the keys per tick, return the backend calls made and how many loads were requested.',
  scenario: 'A query for 50 posts with their authors makes 51 database queries (the N+1 problem). Batching per tick turns the 50 author lookups into one query; caching avoids refetching authors who appear again.',
  requirements: ['Deduplicate within a tick, preserving first occurrence order.', 'With cache on, skip keys fetched in earlier ticks.', 'Split each tick’s keys into chunks of maxBatchSize.'],
  constraints: ['Fetches always succeed in this exercise.', 'The cache lives for one request only.'],
  input: '{ ticks: string[][], maxBatchSize, cache }',
  output: '{ batches: string[][], requested }',
  concepts: ['N+1 queries', 'request batching', 'per-request memoisation', 'event-loop ticks'],
  prerequisites: ['Sets', 'Chunking an array'],
  intuition: 'Wait one tick so all the resolvers can say what they need, then ask the database once.',
  algorithm: ['For each tick, collect distinct keys not cached.', 'Chunk them into calls of maxBatchSize.', 'Mark them cached when caching is on.'],
  pseudocode: ['for tick in ticks:', '  pending = distinct(k for k in tick if not cached(k))', '  for chunk in chunks(pending, max): call(chunk)', '  cache.addAll(pending)'],
  solve,
  code: [
    { src: 'requested += tick.length;', what: 'Counts every load call, duplicates included.', why: 'Comparing it with the number of backend calls shows what batching saved.', how: 'Added per tick before deduplication.' },
    { src: 'if (!pending.includes(key) && !(input.cache && known.has(key))) pending.push(key);', what: 'Collects distinct, uncached keys.', why: 'Each key should be fetched at most once per request.', how: '`includes` keeps first-seen order; fine for small ticks.', alternative: 'A Set preserves insertion order too and is O(1) per check; used when ticks are large.' },
    { src: 'for (let i = 0; i < pending.length; i += input.maxBatchSize) batches.push(pending.slice(i, i + input.maxBatchSize));', what: 'Chunks to the backend’s limit.', why: 'Databases and APIs cap IN-list or batch sizes.', how: 'Consecutive slices.' },
    { src: 'if (input.cache) for (const key of pending) known.add(key);', what: 'Remembers fetched keys.', why: 'Later ticks (nested fields) often ask for the same entities again.', how: 'Per request only, so one user never sees another’s data from it.' },
  ],
  sample: { ticks: [['u1', 'u2', 'u1', 'u3'], ['u2', 'u4']], maxBatchSize: 2, cache: true },
  cases: [
    { name: 'dedupe, chunk and cache', kind: 'example', input: { ticks: [['u1', 'u2', 'u1', 'u3'], ['u2', 'u4']], maxBatchSize: 2, cache: true }, expected: { batches: [['u1', 'u2'], ['u3'], ['u4']], requested: 6 }, why: '6 loads, 3 calls; u2 is not fetched twice.' },
    { name: 'no cache refetches', kind: 'edge', input: { ticks: [['a'], ['a']], maxBatchSize: 10, cache: false }, expected: { batches: [['a'], ['a']], requested: 2 }, why: 'Without the cache each tick fetches again.' },
    { name: 'N+1 avoided', kind: 'example', input: { ticks: [['p'], ['a1', 'a2', 'a3', 'a1']], maxBatchSize: 100, cache: true }, expected: { batches: [['p'], ['a1', 'a2', 'a3']], requested: 5 }, why: 'Posts, then one call for all authors.' },
    { name: 'batch size 1 degrades to N calls', kind: 'failure', input: { ticks: [['a', 'b', 'c']], maxBatchSize: 1, cache: true }, expected: { batches: [['a'], ['b'], ['c']], requested: 3 }, why: 'A misconfigured limit brings the N+1 problem back.' },
  ],
  invalid: [{ name: 'zero batch size', input: { ticks: [], maxBatchSize: 0, cache: true }, error: 'maxBatchSize', why: 'No call could carry a key.' }],
  failureScenarios: ['A loader shared across users’ requests leaks cached data between them.', 'A huge batch can be slower than several medium ones (one slow IN query, large payloads).'],
  alternatives: [
    { name: 'Join in the resolver (lookahead)', tradeoff: 'One query for the whole tree; couples resolvers to the database shape.' },
    { name: 'Time-window batching', tradeoff: 'Wait a few ms instead of one tick: bigger batches, added latency.' },
  ],
  complexity: { time: 'O(n²) worst case here (includes); O(n) with a Set', space: 'O(n)', note: 'n keys per request.' },
  mistakes: ['Global cache shared across requests.', 'Not deduplicating within a tick.', 'Ignoring the backend’s batch limit.'],
  hints: ['Group loads by tick.', 'Which keys can you skip?', 'How do you respect the size limit?'],
  practice: ['Add failures: a batch call fails — which load() promises should reject?', 'Measure calls for 50 posts with 10 distinct authors, with and without cache.'],
  assessment: [
    { competency: 'predictive', prompt: 'One tick loads a, b, a, c with maxBatchSize 2. Calls?', options: ['1', '2', '3', '4'], answer: 1, why: 'Distinct a, b, c → [a, b], [c].' },
    { competency: 'conceptual', prompt: 'Why is the DataLoader cache scoped to one request?', answer: 'Different users may be allowed to see different data, and data changes between requests; a global cache would leak or serve stale data.', why: 'Scope of memoisation.' },
  ],
};
