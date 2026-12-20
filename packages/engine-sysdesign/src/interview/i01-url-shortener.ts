import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'client',
  arrivalRate: 4000,
  components: [
    c('client', 'client', 'Browsers following short links', 1, 0),
    c('lb', 'gateway', 'Load balancer', 2, 0.2),
    c('app', 'service', 'Redirect service', 16, 3),
    c('cache', 'cache', 'Link cache (Redis)', 4, 0.5, 0.95),
    c('db', 'database', 'Link store', 4, 8),
  ],
  links: [l('client', 'lb'), l('lb', 'app'), l('app', 'cache'), l('cache', 'db', 0.05)],
};

export const i01: InterviewPrompt = {
  id: 'sdi-01',
  source: { label: 'I1', title: 'Design URL Shortener' },
  credit: interviewCredit('I1', 'Design URL Shortener', [
    { label: 'ByteByteGo — Design a URL shortener', url: 'https://bytebytego.com/courses/system-design-interview/design-a-url-shortener' },
    { label: 'Hello Interview — Bit.ly breakdown', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly' },
    { label: 'karanpratapsingh/system-design — URL shortener', url: 'https://www.mintlify.com/karanpratapsingh/system-design/interviews/url-shortener' },
  ]),
  statement:
    'Design a service that turns a long URL into a short code (sho.rt/abc123) and redirects anyone who opens the short link to the original. Reads vastly outnumber writes, a redirect must feel instant, and a code, once issued, must keep working for years.',
  functional: ['Create a short link for a long URL, optionally with a custom alias and an expiry.', 'Redirect a short code to its long URL with HTTP 301/302.', 'Let the owner delete or disable a link.', 'Count clicks per link (approximate is fine).'],
  nonFunctional: ['Redirect p99 under 50 ms at the edge region.', '99.99% availability for redirects; creation may degrade first.', 'Codes are unguessable enough that links cannot be enumerated cheaply.', 'Durable: an issued code is never lost or reassigned.'],
  clarifying: [
    { question: 'Read-to-write ratio?', assumption: 'About 100 redirects per link created.' },
    { question: 'Can links be edited to point elsewhere?', assumption: 'No; only disabled. Editing makes caching and abuse handling harder.' },
    { question: 'How long must codes live?', assumption: 'Forever by default; optional expiry.' },
    { question: 'Do we need analytics in real time?', assumption: 'No; counts may lag by minutes.' },
  ],
  capacity: {
    input: { users: 43_200_000, requestsPerUserPerDay: 2, peakFactor: 4, bytesPerRequest: 5 },
    expected: { averageRps: 1000, peakRps: 4000 },
    assumptions: ['43.2 M daily active clickers, 2 redirects each.', 'Peak is 4× average.', 'Writes are 1% of requests and a stored link is ~500 B, so 5 B per request on average.'],
    derived: ['864 k new links per day → about 432 MB/day, ~158 GB/year.', '7 base62 characters give 62^7 ≈ 3.5 × 10^12 codes — thousands of years at this rate.', 'A hot set of 20% of links in cache: ~20% × a year of links ≈ 32 GB of RAM.'],
  },
  api: [
    { method: 'POST', path: '/v1/links { longUrl, alias?, expiresAt? } → { code }', purpose: 'Create a link (authenticated, rate-limited).' },
    { method: 'GET', path: '/{code} → 301/302 Location', purpose: 'Redirect; 404 when unknown, 410 when disabled or expired.' },
    { method: 'DELETE', path: '/v1/links/{code}', purpose: 'Disable a link (owner only).' },
  ],
  dataModel: [
    { entity: 'link', fields: ['code (PK)', 'long_url', 'owner_id', 'created_at', 'expires_at', 'disabled'], store: 'Key-value / wide-column store', why: 'Single-key lookups at huge read volume; no joins needed.' },
    { entity: 'click_count', fields: ['code', 'day', 'count'], store: 'Analytics store fed by a log', why: 'Keeps counting off the redirect path.' },
  ],
  architecture,
  components: [
    { id: 'client', responsibility: 'Browsers and apps that open short links.' },
    { id: 'lb', responsibility: 'Terminates TLS and spreads requests across redirect servers.' },
    { id: 'app', responsibility: 'Stateless: looks up the code, returns the redirect, emits a click event asynchronously.' },
    { id: 'cache', responsibility: 'Holds hot code → URL mappings; misses fall through to the store.' },
    { id: 'db', responsibility: 'Source of truth for links; replicated across zones.' },
  ],
  deepDives: [
    { topic: 'Code generation', design: 'Hand out ranges of a global counter to each app server (e.g. 1 M ids per lease) and base62-encode them, scrambled with a reversible permutation so codes are not sequential.', tradeoff: 'No collisions and no read-before-write, but needs a small coordination service; hashing the URL avoids coordination but needs collision checks.' },
    { topic: '301 vs 302', design: 'Use 302 when click analytics matter (every click reaches us); 301 lets browsers cache and cuts load.', tradeoff: 'Analytics accuracy versus load and latency.' },
    { topic: 'Caching', design: 'Read-through cache keyed by code with long TTL; links are immutable, so invalidation is only needed on disable.', tradeoff: 'Disabled links may live in cache until the TTL or an explicit purge.' },
  ],
  flows: [
    { name: 'Create', steps: ['Client POSTs the long URL.', 'App validates it and checks abuse lists.', 'App takes the next id from its leased range and encodes it.', 'App writes the link to the store and returns the code.'] },
    { name: 'Redirect', steps: ['Browser requests /{code}.', 'App checks the cache; on a miss reads the store and fills the cache.', 'App returns 302 with Location.', 'App publishes a click event to the analytics log without waiting.'] },
  ],
  scaling: ['Redirect servers are stateless: add replicas behind the load balancer.', 'Shard the link store by code (hash) — every lookup has the shard key.', 'Serve redirects from several regions with read replicas; writes go to one home region.', 'Put popular codes at the CDN edge when 301 is acceptable.'],
  reliability: [
    { failure: 'Cache cluster down', handling: 'Fall back to the store with a concurrency limit; shed creation traffic first.' },
    { failure: 'Id range service unavailable', handling: 'Servers keep using their already-leased ranges; creation fails only when a range runs out.' },
    { failure: 'Region outage', handling: 'DNS fails over to another region holding replicas of the link table.' },
  ],
  security: ['Scan long URLs against malware/phishing lists; allow reporting and disabling.', 'Rate-limit creation per account and IP; require auth for custom aliases.', 'Use non-sequential codes so links cannot be enumerated.'],
  tradeoffs: [
    { decision: 'Key generation', chose: 'Counter ranges + base62', gaveUp: 'Stateless hashing of the URL.' },
    { decision: 'Redirect status', chose: '302 for analytics', gaveUp: 'Browser caching of 301.' },
  ],
  alternatives: [
    { name: 'Hash(longUrl) truncated', tradeoff: 'Same URL gets the same code; collisions need retries.' },
    { name: 'Relational database with auto-increment', tradeoff: 'Simple at small scale; one write primary becomes the limit.' },
  ],
  evolution: [
    { change: 'Enterprise customers want their own domains', response: 'Key links by (domain, code) and route by Host header.' },
    { change: 'Links become editable', response: 'Shorter cache TTLs and versioned entries; purge on edit.' },
  ],
  rubric: [
    { dimension: 'Requirements', weak: 'Starts drawing boxes immediately.', solid: 'Separates redirect and create paths and their volumes.', strong: 'Quantifies read/write ratio and lets it drive every later choice.' },
    { dimension: 'Key generation', weak: 'Random codes with no collision plan.', solid: 'Hash or counter with collision handling.', strong: 'Compares both, sizes the key space, prevents enumeration.' },
    { dimension: 'Read path', weak: 'Every redirect hits the database.', solid: 'Adds a cache.', strong: 'Explains immutability, hit rate and what happens when the cache fails.' },
    { dimension: 'Operations', weak: 'No failure handling.', solid: 'Replication and multi-AZ.', strong: 'Degrades creation before redirects; abuse handling.' },
  ],
  experiments: [
    { name: 'No cache', what: 'Send every redirect straight to the store.', design: vary(architecture, { links: [l('client', 'lb'), l('lb', 'app'), l('app', 'db')] }), expect: { bottleneck: 'db', saturated: true }, lesson: '4 000 lookups/s against a store that serves 500: the cache is what makes the design work.' },
    { name: 'Viral campaign doubles traffic', what: 'Arrival rate 8 000/s.', design: vary(architecture, { arrivalRate: 8000 }), expect: { bottleneck: 'app', saturated: true }, lesson: 'The stateless redirect tier saturates first — the cheapest tier to scale out.' },
  ],
  exercises: [
    { task: 'Size the key: how many base62 characters cover 10 years of creation at 864 k links/day with 100× headroom?', hint: '864 k × 3650 × 100 ≈ 3.2 × 10^11.', check: '62^7 ≈ 3.5 × 10^12 ≥ 3.2 × 10^11, while 62^6 ≈ 5.7 × 10^10 is too small → 7 characters.' },
    { task: 'In the studio, find the smallest number of redirect replicas that keeps utilisation under 80% at 4 000/s.', hint: 'Each replica serves 1000 / 3 ≈ 333 requests/s.', check: '4 000 / (0.8 × 333.3) = 15.0, and 15 replicas run at exactly 80% (4 000 / 5 000), so 16 replicas (≈ 75%).' },
  ],
};
