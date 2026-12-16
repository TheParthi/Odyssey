import { c, interviewCredit, l, vary, type InterviewPrompt } from './types.js';

const architecture = {
  entry: 'clients',
  arrivalRate: 100000,
  components: [
    c('clients', 'client', 'API clients', 1, 0),
    c('edge', 'gateway', 'Edge gateway', 20, 0.1),
    c('limiter', 'service', 'Rate-limit middleware', 40, 0.3),
    c('counters', 'cache', 'Counter store (sharded Redis)', 16, 0.1),
    c('api', 'service', 'Protected backend API', 600, 10),
  ],
  links: [l('clients', 'edge'), l('edge', 'limiter'), l('limiter', 'counters'), l('limiter', 'api', 0.5)],
};

export const i06: InterviewPrompt = {
  id: 'sdi-06',
  source: { label: 'I6', title: 'Design Rate Limiter' },
  credit: interviewCredit('I6', 'Design Rate Limiter', [
    { label: 'ByteByteGo — Design a rate limiter', url: 'https://bytebytego.com/courses/system-design-interview/design-a-rate-limiter' },
    { label: 'Hello Interview — distributed rate limiter', url: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter' },
  ]),
  statement:
    'Design a distributed rate limiter that sits in front of a public API and enforces rules such as “100 requests per minute per API key” and “10 logins per hour per IP”, across many gateway servers, adding only a millisecond or two to each request.',
  functional: ['Configurable rules by key type (API key, user, IP, endpoint).', 'Allow or reject each request; return 429 with Retry-After.', 'Expose remaining quota headers.', 'Rules change without redeploying.'],
  nonFunctional: ['< 2 ms added latency at p99.', 'Accurate within a few percent across servers.', 'Highly available: limiter failure must not take the API down.', 'Handles 100 k+ requests/s.'],
  clarifying: [
    { question: 'Hard or soft limits?', assumption: 'Soft: small overshoot under races is acceptable.' },
    { question: 'Fail open or closed?', assumption: 'Open for normal APIs, closed for login and payment endpoints.' },
    { question: 'Burst allowance?', assumption: 'Yes — token bucket with burst = limit.' },
  ],
  capacity: {
    input: { users: 8_640_000, requestsPerUserPerDay: 500, peakFactor: 2, bytesPerRequest: 0 },
    expected: { averageRps: 50000, peakRps: 100000 },
    assumptions: ['8.64 M active API keys, 500 requests each per day.', 'Peak 2× average.', 'No per-request storage; counters live in memory.'],
    derived: ['Counter memory: 8.64 M keys × ~3 rules × ~50 B ≈ 1.3 GB — fits in a small Redis cluster.', 'Every request needs one counter round-trip: 100 k ops/s at peak.'],
  },
  api: [
    { method: 'internal', path: 'allow(key, rule) → { allowed, remaining, resetAt }', purpose: 'Called by the gateway per request.' },
    { method: 'PUT', path: '/admin/rules/{id} { match, limit, window, algorithm }', purpose: 'Manage rules.' },
  ],
  dataModel: [
    { entity: 'rule', fields: ['id', 'match (key type, route)', 'limit', 'window', 'algorithm', 'fail_mode'], store: 'Config store, cached in every gateway', why: 'Small and read constantly.' },
    { entity: 'counter', fields: ['key = rule:subject:window', 'tokens / count', 'ttl'], store: 'In-memory store with atomic scripts', why: 'Atomic increment with expiry at high rate.' },
  ],
  architecture,
  components: [
    { id: 'clients', responsibility: 'Call the API with credentials.' },
    { id: 'edge', responsibility: 'TLS termination and authentication; identifies the subject.' },
    { id: 'limiter', responsibility: 'Matches rules, calls the counter store atomically, sets headers, rejects with 429.' },
    { id: 'counters', responsibility: 'Holds counters/token buckets sharded by key; atomic Lua scripts.' },
    { id: 'api', responsibility: 'The protected service; sees only allowed traffic.' },
  ],
  deepDives: [
    { topic: 'Algorithm', design: 'Token bucket (rate + burst) for APIs; sliding-window counter for login abuse.', tradeoff: 'Fixed windows allow 2× bursts at edges; sliding logs are exact but memory-heavy.' },
    { topic: 'Atomicity', design: 'One Lua script per check: read, refill, decrement, set TTL — no read-modify-write race across servers.', tradeoff: 'All checks for a key go to one shard; very hot keys need local pre-limiting.' },
    { topic: 'Latency', design: 'Local in-process token buckets that sync with the central store every few hundred ms for low-risk rules.', tradeoff: 'Lower latency, looser accuracy.' },
  ],
  flows: [
    { name: 'Allowed request', steps: ['Gateway authenticates and finds the subject.', 'Limiter matches rules and runs the atomic script on the shard.', 'Tokens remain: forward to the API with quota headers.'] },
    { name: 'Rejected request', steps: ['Script finds no tokens.', 'Limiter returns 429 with Retry-After.', 'Rejection is counted for abuse dashboards.'] },
  ],
  scaling: ['Shard counters by key hash.', 'Cache rules in every gateway; push updates.', 'Local pre-limiting for extremely hot keys.', 'Per-region counters for global APIs, with looser global limits.'],
  reliability: [
    { failure: 'Counter shard down', handling: 'Fail open (allow) for normal rules, closed for sensitive ones; alert.' },
    { failure: 'Network latency spike to the store', handling: 'Short timeout then fall back to local limits.' },
    { failure: 'Clock skew between servers', handling: 'Window math happens inside the store using its clock.' },
  ],
  security: ['Rate-limit unauthenticated traffic by IP and device fingerprint.', 'Protect login and OTP endpoints with fail-closed rules.', 'Do not leak exact internal limits for abuse-sensitive endpoints.'],
  tradeoffs: [
    { decision: 'Accuracy vs latency', chose: 'Central atomic counters for most rules', gaveUp: 'Pure local limiting (fast, inaccurate).' },
    { decision: 'Failure mode', chose: 'Per-rule fail open/closed', gaveUp: 'One global behaviour.' },
  ],
  alternatives: [
    { name: 'Limit at the load balancer / CDN', tradeoff: 'No custom code; coarse rules.' },
    { name: 'Per-server limits only', tradeoff: 'No shared state; limits multiply with server count.' },
  ],
  evolution: [
    { change: 'Paid tiers with different quotas', response: 'Rules keyed by plan; quotas in the rule cache.' },
    { change: 'Monthly quotas for billing', response: 'Durable counters in a database, separate from per-second limiting.' },
  ],
  rubric: [
    { dimension: 'Algorithms', weak: 'Names one without trade-offs.', solid: 'Compares fixed/sliding/token bucket.', strong: 'Picks per use case and explains burst behaviour.' },
    { dimension: 'Distribution', weak: 'In-memory per server.', solid: 'Central store.', strong: 'Atomic scripts, sharding, hot keys, multi-region.' },
    { dimension: 'Failure', weak: 'Not considered.', solid: 'Fail open.', strong: 'Per-rule fail mode with reasoning.' },
    { dimension: 'Client experience', weak: 'Silent drops.', solid: '429.', strong: 'Retry-After, quota headers, documentation.' },
  ],
  experiments: [
    { name: 'Counter store on one shard', what: 'All counters on a single Redis node.', design: vary(architecture, { components: { counters: { replicas: 1 } } }), expect: { bottleneck: 'counters', saturated: true }, lesson: 'One node serves 10 000 ops/s; the limiter itself becomes the outage.' },
    { name: 'Limiter fails open during an attack', what: 'Everything is allowed through.', design: vary(architecture, { links: [l('clients', 'edge'), l('edge', 'limiter'), l('limiter', 'counters'), l('limiter', 'api')] }), expect: { bottleneck: 'api', saturated: true }, lesson: 'Fail-open keeps the API reachable only until the attack load arrives; sensitive routes need fail-closed.' },
  ],
  exercises: [
    { task: 'A fixed 1-minute window allows 100 requests. What is the worst burst a client can get across a window edge?', hint: 'End of one window plus start of the next.', check: '200 requests within about one second.' },
    { task: 'Write the token-bucket refill for rate r/s and capacity b at time t.', hint: 'Tokens grow linearly, capped.', check: 'tokens = min(b, tokens + r × (t − last)); last = t; allow if tokens ≥ 1, then tokens −= 1.' },
  ],
};
