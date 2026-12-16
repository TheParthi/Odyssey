import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CoalesceInput {
  /** How long one backend fetch takes. */
  readonly fetchMs: number;
  /** How long a fetched value stays in the cache after it arrives. */
  readonly ttlMs: number;
  /** Whether concurrent misses for a key share one fetch. Off shows the stampede. */
  readonly coalesce: boolean;
  readonly gets: ReadonlyArray<{ readonly at: number; readonly key: string }>;
}

export type GetResult = 'hit' | 'miss-fetch' | 'miss-wait';

export interface CoalesceOutput {
  readonly results: ReadonlyArray<GetResult>;
  readonly backendFetches: number;
}

export function solve(input: CoalesceInput, rec: Recorder): CoalesceOutput {
  if (!(input.fetchMs > 0) || !(input.ttlMs > 0)) throw new Error('fetchMs and ttlMs must be positive');
  /** Per key: when the in-flight fetch completes, and when that value expires. */
  const state = new Map<string, { readyAt: number; expiresAt: number }>();
  let backendFetches = 0;
  let last = -Infinity;
  const results = input.gets.map(({ at, key }): GetResult => {
    if (at < last) throw new Error('gets must be in time order');
    last = at;
    const s = state.get(key);
    if (s !== undefined && at >= s.readyAt && at < s.expiresAt) {
      rec.step(`t=${String(at)} ${key}: hit`, { key, result: 'hit', backendFetches });
      return 'hit';
    }
    if (s !== undefined && at < s.readyAt && input.coalesce) {
      rec.step(`t=${String(at)} ${key}: miss, a fetch is already running (ready at ${String(s.readyAt)}) → wait for it`, { key, result: 'miss-wait', backendFetches });
      return 'miss-wait';
    }
    backendFetches++;
    const readyAt = at + input.fetchMs;
    // Without coalescing a later fetch overwrites the entry; with it, only an absent or expired entry gets here.
    state.set(key, { readyAt, expiresAt: readyAt + input.ttlMs });
    rec.step(`t=${String(at)} ${key}: miss → backend fetch #${String(backendFetches)}, ready at ${String(readyAt)}`, { key, result: 'miss-fetch', backendFetches });
    return 'miss-fetch';
  });
  return { results, backendFetches };
}

const g = (at: number, key = 'home') => ({ at, key });
const burst = [g(0), g(5), g(10), g(40), g(150)];

export const p045: BankProblem<CoalesceInput, CoalesceOutput> = {
  id: 'sd-045',
  source: { number: 45, title: 'Coalesce Concurrent Cache Misses', section: 'Caching', topics: ['Caching', 'Cache Stampede', 'Request Coalescing', 'State Machine'], difficulty: 'Medium', access: 'free' },
  credit: credit(45, 'Coalesce Concurrent Cache Misses', 'Caching'),
  statement:
    'A cache in front of a slow backend receives time-ordered gets. A fetch takes fetchMs; its value is cached for ttlMs after it arrives. With coalescing on, a get that misses while a fetch for the same key is already running waits for that fetch ("miss-wait") instead of starting another. ' +
    'Classify every get as hit, miss-fetch or miss-wait and count backend fetches. With coalescing off, every miss starts its own fetch.',
  scenario: 'The home-page entry expires at peak; 2,000 requests in the next 100 ms all miss and all hit the database at once (a cache stampede). Coalescing turns them into one database query.',
  requirements: ['A key is a hit from readyAt (inclusive) until readyAt + ttl (exclusive).', 'Waiting is possible only while a fetch is in flight (now < readyAt).', 'Count every backend fetch.'],
  constraints: ['Fetches always succeed in this exercise.', 'One cache node.'],
  input: '{ fetchMs, ttlMs, coalesce, gets: [{ at, key }] }',
  output: '{ results: (hit | miss-fetch | miss-wait)[], backendFetches }',
  concepts: ['cache stampede (thundering herd)', 'request coalescing / single flight', 'per-key state machine'],
  prerequisites: ['Problem 12 (TTL cache)'],
  intuition: 'Each key is in one of three states: absent/expired, loading, or cached. A miss during loading should join the load, not start another.',
  algorithm: ['If cached and fresh: hit.', 'If loading and coalescing: wait.', 'Otherwise start a fetch: state becomes loading until readyAt, then cached until expiry.'],
  pseudocode: ['s = state[key]', 'if s and s.ready <= t < s.expires: hit', 'elif s and t < s.ready and coalesce: wait', 'else: fetches++; state[key] = (t + fetch, t + fetch + ttl); miss-fetch'],
  solve,
  code: [
    { src: 'if (s !== undefined && at >= s.readyAt && at < s.expiresAt) {', what: 'The cached state.', why: 'A finished, unexpired fetch serves everyone.', how: 'Inclusive at readyAt, exclusive at expiry.' },
    { src: 'if (s !== undefined && at < s.readyAt && input.coalesce) {', what: 'The loading state: join the running fetch.', why: 'This one check is the whole cure for a stampede.', how: 'Only when a fetch is in flight for this key.', alternative: 'Serve the stale value while one request refreshes (stale-while-revalidate) — no waiting at all, at the price of briefly stale data.' },
    { src: 'backendFetches++;', what: 'Counts a real backend call.', why: 'The count is the stampede measure the scenario cares about.', how: 'Only reached when neither a hit nor a wait is possible.' },
    { src: 'state.set(key, { readyAt, expiresAt: readyAt + input.ttlMs });', what: 'Starts a fetch and records when it lands.', why: 'Later gets need to know whether to hit, wait or fetch.', how: 'The expiry counts from arrival, not from the request.' },
  ],
  sample: { fetchMs: 100, ttlMs: 1000, coalesce: true, gets: burst },
  cases: [
    { name: 'coalesced burst', kind: 'example', input: { fetchMs: 100, ttlMs: 1000, coalesce: true, gets: burst }, expected: { results: ['miss-fetch', 'miss-wait', 'miss-wait', 'miss-wait', 'hit'], backendFetches: 1 }, why: 'Four concurrent misses, one fetch.' },
    { name: 'the stampede without coalescing', kind: 'failure', input: { fetchMs: 100, ttlMs: 1000, coalesce: false, gets: burst }, expected: { results: ['miss-fetch', 'miss-fetch', 'miss-fetch', 'miss-fetch', 'hit'], backendFetches: 4 }, why: 'Every concurrent miss hits the backend.' },
    { name: 'expiry starts a new fetch', kind: 'edge', input: { fetchMs: 10, ttlMs: 50, coalesce: true, gets: [g(0), g(10), g(59), g(60), g(65)] }, expected: { results: ['miss-fetch', 'hit', 'hit', 'miss-fetch', 'miss-wait'], backendFetches: 2 }, why: 'Ready at 10, expires at 60; the get at 60 refetches.' },
    { name: 'different keys do not share fetches', kind: 'edge', input: { fetchMs: 100, ttlMs: 100, coalesce: true, gets: [g(0, 'a'), g(1, 'b')] }, expected: { results: ['miss-fetch', 'miss-fetch'], backendFetches: 2 }, why: 'Coalescing is per key.' },
  ],
  invalid: [{ name: 'zero fetch time', input: { fetchMs: 0, ttlMs: 1, coalesce: true, gets: [] }, error: 'must be positive', why: 'A fetch always takes time.' }],
  failureScenarios: ['If the single shared fetch fails, every waiter fails with it; real systems let one waiter retry.', 'With many cache nodes, each coalesces separately: the backend still sees one fetch per node.', 'Waiters pile up behind a very slow fetch and exhaust connection pools.'],
  alternatives: [
    { name: 'Stale-while-revalidate', tradeoff: 'Serve the old value during refresh; no waits, briefly stale.' },
    { name: 'Probabilistic early refresh', tradeoff: 'Refresh randomly before expiry so entries rarely expire under load; needs tuning.' },
    { name: 'Distributed lock per key', tradeoff: 'Coalesces across nodes; adds a lock service and its failure modes.' },
  ],
  complexity: { time: 'O(1) per get', space: 'O(keys)', note: 'One state record per key.' },
  mistakes: ['Coalescing across different keys.', 'Letting waiters start their own fetch after a short timeout, recreating the stampede.', 'Counting expiry from the request time.'],
  hints: ['List the states a key can be in.', 'What should a miss do when a fetch is already running?', 'When does the cached value stop being valid?'],
  practice: ['Add fetch failures: what happens to waiters, and who retries?', 'Add stale-while-revalidate and compare backend load on the burst.'],
  assessment: [
    { competency: 'predictive', prompt: 'fetch 100 ms, coalescing on, gets for one key at 0, 50, 100. Backend fetches?', options: ['1', '2', '3'], answer: 0, why: '0 fetches; 50 waits; at 100 the value is ready (hit).' },
    { competency: 'diagnostic', prompt: 'Database load spikes exactly when a popular cache entry expires. Name the problem and a fix.', answer: 'A cache stampede; coalesce misses per key (single flight) or refresh before expiry / serve stale while revalidating.', why: 'Recognising the pattern.' },
  ],
};
