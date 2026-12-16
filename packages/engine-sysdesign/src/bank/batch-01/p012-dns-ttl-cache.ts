import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** Operations in time order. `at` is in seconds; a later operation never has a smaller `at`. */
export type CacheOp =
  | { readonly op: 'put'; readonly name: string; readonly address: string; readonly ttl: number; readonly at: number }
  | { readonly op: 'get'; readonly name: string; readonly at: number };

export interface CacheInput {
  /** Most names held at once; the entry closest to expiry is evicted to make room. */
  readonly capacity: number;
  readonly ops: ReadonlyArray<CacheOp>;
}

/** One result per `get`, in order: the cached address, or null for a miss. */
export type CacheOutput = ReadonlyArray<string | null>;

export function solve(input: CacheInput, rec: Recorder): CacheOutput {
  if (!Number.isInteger(input.capacity) || input.capacity < 1) throw new Error('capacity must be a whole number ≥ 1');
  const entries = new Map<string, { address: string; expiresAt: number }>();
  const results: Array<string | null> = [];
  let now = -Infinity;
  for (const op of input.ops) {
    if (op.at < now) throw new Error(`Time went backwards at ${op.op} ${op.name}`);
    now = op.at;
    const name = op.name.toLowerCase();
    for (const [n, e] of entries) if (e.expiresAt <= now) entries.delete(n);
    if (op.op === 'put') {
      if (!(op.ttl >= 0)) throw new Error(`TTL for ${name} must not be negative`);
      if (op.ttl === 0) { rec.step(`t=${String(now)} put ${name} with TTL 0: not cached`, { size: entries.size }); continue; }
      if (!entries.has(name) && entries.size >= input.capacity) {
        let victim: string | null = null;
        let soonest = Infinity;
        for (const [n, e] of entries) if (e.expiresAt < soonest) { soonest = e.expiresAt; victim = n; }
        if (victim !== null) entries.delete(victim);
        rec.step(`Cache full: evicted ${victim ?? '—'}, the entry closest to expiry`, { evicted: victim });
      }
      entries.set(name, { address: op.address, expiresAt: now + op.ttl });
      rec.step(`t=${String(now)} put ${name} → ${op.address}, valid until t=${String(now + op.ttl)}`, { cached: Object.fromEntries(entries) });
    } else {
      const hit = entries.get(name);
      results.push(hit === undefined ? null : hit.address);
      rec.step(`t=${String(now)} get ${name}: ${hit === undefined ? 'miss' : `hit ${hit.address}`}`, { result: hit?.address ?? null });
    }
  }
  return results;
}

const put = (name: string, address: string, ttl: number, at: number): CacheOp => ({ op: 'put', name, address, ttl, at });
const get = (name: string, at: number): CacheOp => ({ op: 'get', name, at });

export const p012: BankProblem<CacheInput, CacheOutput> = {
  id: 'sd-012',
  source: { number: 12, title: 'Implement a DNS TTL Cache', section: 'Networking', topics: ['DNS', 'Caching', 'Hash Map'], difficulty: 'Medium', access: 'free' },
  credit: credit(12, 'Implement a DNS TTL Cache', 'Networking'),
  statement:
    'Build a resolver cache from a list of timed operations. `put` stores a name’s address for ttl seconds; `get` returns the address if the entry has not expired, otherwise null. ' +
    'An entry stored at time t with TTL d is valid while now < t + d. A TTL of 0 means "do not cache". The cache holds at most `capacity` names; when full, a new name evicts the entry closest to expiry. Names are case-insensitive.',
  scenario: 'A service resolves the same partner hostname thousands of times a second. Caching for the record’s TTL removes almost all lookups — but caching past the TTL kept traffic going to a decommissioned server for an hour.',
  requirements: ['Expire exactly at t + TTL (an entry is gone at that instant).', 'TTL 0 is never cached.', 'Re-putting a name refreshes it without evicting anything.', 'Evict the soonest-to-expire entry when full; refuse time going backwards.'],
  constraints: ['Operations arrive in time order.', 'Small capacity (tens of entries).'],
  input: '{ capacity, ops: (put { name, address, ttl, at } | get { name, at })[] }',
  output: '(string | null)[] — one per get.',
  concepts: ['TTL', 'expiry', 'eviction policy', 'stale data vs load'],
  prerequisites: ['Problem 10 (CNAME chains)', 'Hash maps'],
  intuition: 'Store each answer with the moment it stops being trustworthy. Before answering, throw away anything past that moment.',
  algorithm: ['On each operation, advance the clock and drop expired entries.', 'put: skip TTL 0; if full and the name is new, evict the soonest expiry; store with expiresAt = at + ttl.', 'get: return the stored address or null.'],
  pseudocode: ['for op in ops:', '  now = op.at; drop entries with expiresAt <= now', '  if put and ttl > 0:', '    if full and new: evict min(expiresAt)', '    cache[name] = (address, now + ttl)', '  if get: emit cache[name]?.address'],
  solve,
  code: [
    { src: 'for (const [n, e] of entries) if (e.expiresAt <= now) entries.delete(n);', what: 'Removes expired entries before every operation.', why: 'A get must never return an address past its TTL; also frees room before deciding to evict.', how: '"≤ now" means an entry dies at exactly t + TTL.', alternative: 'Lazy expiry (check only the entry being read) is cheaper per operation but lets dead entries occupy capacity.' },
    { src: "if (op.ttl === 0) {", what: 'Honours "do not cache".', why: 'Operators set TTL 0 during migrations precisely so that resolvers ask every time.', how: 'Skips storing; any older entry for the name stays until it expires.' },
    { src: 'if (!entries.has(name) && entries.size >= input.capacity) {', what: 'Decides whether to evict.', why: 'Refreshing an existing name needs no room.', how: 'Only a new name in a full cache triggers eviction.' },
    { src: 'for (const [n, e] of entries) if (e.expiresAt < soonest) { soonest = e.expiresAt; victim = n; }', what: 'Finds the entry closest to expiry.', why: 'It has the least useful life left.', how: 'Linear scan; the first-inserted wins ties because Map keeps insertion order.', alternative: 'LRU (least recently used) keeps popular names better; a heap ordered by expiry makes eviction O(log n).' },
    { src: 'entries.set(name, { address: op.address, expiresAt: now + op.ttl });', what: 'Stores the answer with its deadline.', why: 'Expiry is computed once, at insert, from the record’s TTL.', how: 'Overwrites an existing entry for the name, refreshing it.' },
  ],
  sample: { capacity: 2, ops: [put('api.partner.test', '198.51.100.4', 30, 0), get('api.partner.test', 10), get('API.partner.test', 29), get('api.partner.test', 30)] },
  cases: [
    { name: 'hit, then expiry at exactly t + TTL', kind: 'example', input: { capacity: 2, ops: [put('a.test', '192.0.2.1', 30, 0), get('a.test', 29), get('a.test', 30)] }, expected: ['192.0.2.1', null], why: 'Valid while now < 30; gone at 30.' },
    { name: 'eviction of the soonest expiry', kind: 'example', input: { capacity: 2, ops: [put('a.test', '1', 100, 0), put('b.test', '2', 10, 0), put('c.test', '3', 50, 1), get('a.test', 2), get('b.test', 2), get('c.test', 2)] }, expected: ['1', null, '3'], why: 'b expires first, so it makes room for c.' },
    { name: 'TTL 0 and a refresh', kind: 'edge', input: { capacity: 1, ops: [put('x.test', 'old', 0, 0), get('x.test', 0), put('x.test', 'v1', 5, 1), put('x.test', 'v2', 5, 4), get('x.test', 8)] }, expected: [null, 'v2'], why: 'TTL 0 stores nothing; the refresh at 4 extends validity to 9.' },
    { name: 'case-insensitive names', kind: 'edge', input: { capacity: 1, ops: [put('Shop.Test', '1', 10, 0), get('shop.test', 1)] }, expected: ['1'], why: 'DNS names ignore case.' },
    { name: 'server moved: stale entry until expiry', kind: 'failure', input: { capacity: 1, ops: [put('db.test', 'old-ip', 60, 0), get('db.test', 59), get('db.test', 60)] }, expected: ['old-ip', null], why: 'The cache keeps serving the old address for the full TTL — why TTLs are lowered before a migration.' },
  ],
  invalid: [
    { name: 'time going backwards', input: { capacity: 1, ops: [get('a', 5), get('a', 4)] }, error: 'Time went backwards', why: 'Expiry is meaningless without a monotonic clock.' },
    { name: 'zero capacity', input: { capacity: 0, ops: [] }, error: 'capacity', why: 'Nothing could be cached.' },
  ],
  failureScenarios: ['A long TTL keeps clients on a dead address after a failover until the entry expires.', 'Very short TTLs push load onto the authoritative servers and add a lookup to many requests.', 'Using a wall clock that jumps backwards (NTP correction) can make entries live too long; real caches use a monotonic clock.'],
  alternatives: [
    { name: 'LRU eviction', tradeoff: 'Keeps hot names; may evict an entry with a long life left.' },
    { name: 'Serve-stale (RFC 8767)', tradeoff: 'Return an expired answer when the authority is unreachable — better availability, risk of stale routing.' },
    { name: 'Negative caching', tradeoff: 'Also cache "no such name" for a short time to cut repeated failing lookups.' },
  ],
  complexity: { time: 'O(c) per operation for capacity c (expiry sweep and eviction scan)', space: 'O(c)', note: 'A heap or timer wheel makes both O(log c).' },
  mistakes: ['Expiring at t + TTL + 1 (off by one).', 'Caching TTL-0 answers.', 'Evicting when refreshing an existing name.', 'Comparing names case-sensitively.'],
  hints: ['Store the expiry time, not the TTL.', 'Clean out expired entries before you answer anything.', 'Only a new name needs room.'],
  practice: ['Change the eviction to LRU and find an input where the two policies differ.', 'Add negative caching with a fixed 5-second TTL.'],
  assessment: [
    { competency: 'predictive', prompt: 'Put at t=10 with TTL 20. Is a get at t=30 a hit?', options: ['Yes', 'No'], answer: 1, why: 'Valid while now < 30.' },
    { competency: 'transfer', prompt: 'You will move a database to a new IP tomorrow. What do you do with its DNS TTL today, and why?', answer: 'Lower it well ahead (e.g. to 60 s) and wait at least the old TTL, so caches stop holding the old address for long; raise it again after.', why: 'Applies TTL behaviour to an operation.' },
  ],
};
