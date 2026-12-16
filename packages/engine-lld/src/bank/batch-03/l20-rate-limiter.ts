import { lldCredit, t, type LldProblem } from '../types.js';

export type LimitOp =
  | { readonly op: 'config'; readonly algorithm: string; readonly limit: number; readonly windowMs: number }
  | { readonly op: 'request'; readonly client: string; readonly at: number };

class Decision {
  constructor(readonly allowed: boolean, readonly remaining: number, readonly retryInMs: number) {}
  toString(): string {
    return this.allowed ? `allowed (remaining ${String(this.remaining)})` : `rejected (retry in ${String(this.retryInMs)} ms)`;
  }
}

/** One client's limiter. Time is passed in, never read from a clock, so behaviour is exact and testable. */
interface LimiterAlgorithm {
  tryAcquire(at: number): Decision;
}

class FixedWindow implements LimiterAlgorithm {
  private window = -1;
  private count = 0;
  constructor(private readonly limit: number, private readonly w: number) {}
  tryAcquire(at: number): Decision {
    const current = Math.floor(at / this.w);
    if (current !== this.window) {
      this.window = current;
      this.count = 0;
    }
    if (this.count >= this.limit) return new Decision(false, 0, (current + 1) * this.w - at);
    this.count += 1;
    return new Decision(true, this.limit - this.count, 0);
  }
}

class SlidingLog implements LimiterAlgorithm {
  private readonly log: number[] = [];
  constructor(private readonly limit: number, private readonly w: number) {}
  tryAcquire(at: number): Decision {
    // Keep only requests inside the last w milliseconds: (at - w, at].
    while (this.log.length > 0 && (this.log[0] ?? 0) <= at - this.w) this.log.shift();
    if (this.log.length >= this.limit) return new Decision(false, 0, (this.log[0] ?? at) + this.w - at);
    this.log.push(at);
    return new Decision(true, this.limit - this.log.length, 0);
  }
}

/** Tokens are stored multiplied by w so refills stay whole numbers: one token = w units, refill = limit units per ms. */
class TokenBucket implements LimiterAlgorithm {
  private units: number;
  private last: number | null = null;
  constructor(private readonly limit: number, private readonly w: number) {
    this.units = limit * w;
  }
  tryAcquire(at: number): Decision {
    if (this.last !== null) this.units = Math.min(this.limit * this.w, this.units + (at - this.last) * this.limit);
    this.last = at;
    if (this.units < this.w) return new Decision(false, 0, Math.ceil((this.w - this.units) / this.limit));
    this.units -= this.w;
    return new Decision(true, Math.floor(this.units / this.w), 0);
  }
}

class LimiterFactory {
  constructor(readonly algorithm: string, readonly limit: number, readonly windowMs: number) {
    if (!['fixed', 'sliding', 'bucket'].includes(algorithm)) throw new Error(`Unknown algorithm ${algorithm}`);
    if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowMs) || windowMs < 1) throw new Error('Limit and window must be positive whole numbers');
  }
  create(): LimiterAlgorithm {
    if (this.algorithm === 'fixed') return new FixedWindow(this.limit, this.windowMs);
    if (this.algorithm === 'sliding') return new SlidingLog(this.limit, this.windowMs);
    return new TokenBucket(this.limit, this.windowMs);
  }
}

class RateLimiter {
  private readonly perClient = new Map<string, { limiter: LimiterAlgorithm; last: number }>();
  constructor(private readonly factory: LimiterFactory) {}
  request(client: string, at: number): string {
    let entry = this.perClient.get(client);
    if (entry === undefined) {
      entry = { limiter: this.factory.create(), last: at };
      this.perClient.set(client, entry);
    }
    if (at < entry.last) throw new Error(`Time went backwards for ${client}`);
    entry.last = at;
    return `${client}@${String(at)}: ${entry.limiter.tryAcquire(at).toString()}`;
  }
}

function simulate(ops: ReadonlyArray<LimitOp>): string[] {
  let rl: RateLimiter | null = null;
  return ops.map((o) => {
    if (o.op === 'config') {
      rl = new RateLimiter(new LimiterFactory(o.algorithm, o.limit, o.windowMs));
      return `${o.algorithm}: ${String(o.limit)} per ${String(o.windowMs)} ms`;
    }
    if (rl === null) throw new Error('Configure the limiter first');
    return rl.request(o.client, o.at);
  });
}

const source = { number: 20, title: 'Rate Limiter', level: 'Intermediate', origin: 'owner-brief' } as const;
const req = (client: string, at: number): LimitOp => ({ op: 'request', client, at });
const cfg = (algorithm: string): LimitOp => ({ op: 'config', algorithm, limit: 2, windowMs: 1000 });

export const l20: LldProblem<ReadonlyArray<LimitOp>, string[]> = {
  id: 'lld-20',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD API rate limiter', url: 'https://www.techinterview.org/post/3233466721/lld-api-rate-limiter/' },
    { label: 'LLD collection (kumaransg) — RateLimiter', url: 'https://github.com/kumaransg/LLD/tree/main/Low_level_Design_Problems/RateLimiter' },
    { label: 'low-level-design-primer — questions list (rate limiter prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
  ]),
  statement:
    'Design an in-process rate limiter library: each client may make at most N requests per window. The algorithm is configurable — fixed window, sliding log or token bucket — and every decision says how many requests remain or how long to wait. Time is passed in, so behaviour is exact and testable. (The distributed version is System Design interview prompt I6.)',
  functional: ['Configure algorithm, limit and window.', 'Decide allow/reject per client request at a given time.', 'Report remaining requests or retry delay.', 'Keep clients independent.'],
  nonFunctional: ['O(1) per request for fixed window and bucket; O(limit) memory per client for the log.', 'Algorithms swappable without changing callers.'],
  clarifying: [
    { question: 'Burst behaviour?', assumption: 'Depends on the algorithm; comparing them is the point.' },
    { question: 'Time source?', assumption: 'Passed in by the caller (milliseconds).' },
    { question: 'Thread safety?', assumption: 'Single-threaded here; locking per client is an extension.' },
  ],
  entities: [
    { name: 'RateLimiter', responsibility: 'Keeps one limiter per client and checks time order.' },
    { name: 'LimiterFactory', responsibility: 'Validates configuration and creates per-client limiters.' },
    { name: 'LimiterAlgorithm', responsibility: 'Decides one request at a time.' },
    { name: 'FixedWindow', responsibility: 'Counts requests in aligned windows.' },
    { name: 'SlidingLog', responsibility: 'Remembers request times in the last window.' },
    { name: 'TokenBucket', responsibility: 'Refills tokens continuously; spends one per request.' },
    { name: 'Decision', responsibility: 'Allowed, remaining, retry delay.' },
  ],
  relationships: [
    { from: 'RateLimiter', to: 'LimiterFactory', kind: 'association', multiplicity: '1 → 1', why: 'Creates limiters for new clients.' },
    { from: 'RateLimiter', to: 'LimiterAlgorithm', kind: 'composition', multiplicity: '1 → 0..* (one per client)', why: 'Each client has its own state.' },
    { from: 'FixedWindow', to: 'LimiterAlgorithm', kind: 'realization', multiplicity: '', why: 'One limiting algorithm.' },
    { from: 'SlidingLog', to: 'LimiterAlgorithm', kind: 'realization', multiplicity: '', why: 'One limiting algorithm.' },
    { from: 'TokenBucket', to: 'LimiterAlgorithm', kind: 'realization', multiplicity: '', why: 'One limiting algorithm.' },
    { from: 'LimiterAlgorithm', to: 'Decision', kind: 'dependency', multiplicity: '', why: 'Returns a decision for each request.' },
  ],
  model: {
    types: [
      t('rl', 'RateLimiter', 'class', ['request:limiting'], [['factory', 'fac'], ['perClient', 'alg']]),
      t('fac', 'LimiterFactory', 'class', ['create:creation']),
      t('alg', 'LimiterAlgorithm', 'interface', ['tryAcquire:limiting']),
      t('fixed', 'FixedWindow', 'class', ['tryAcquire:limiting'], [], ['alg']),
      t('slide', 'SlidingLog', 'class', ['tryAcquire:limiting'], [], ['alg']),
      t('bucket', 'TokenBucket', 'class', ['tryAcquire:limiting'], [], ['alg']),
      t('dec', 'Decision', 'class', ['toString:result']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'LimiterAlgorithm and its three implementations', why: 'Same question (“may this request pass?”), different trade-offs between memory, accuracy and burstiness.' },
    { name: 'Factory', where: 'LimiterFactory', why: 'Each new client needs a fresh limiter of the configured kind; the factory is the one place that knows how to make it.' },
  ],
  simulate,
  code: [
    { src: 'if (this.count >= this.limit) return new Decision(false, 0, (current + 1) * this.w - at);', what: 'Fixed window: reject once the count is used; retry at the next window start.', why: 'Cheap: one counter per client.', how: 'Windows are aligned to multiples of w.' },
    { src: '// Keep only requests inside the last w milliseconds: (at - w, at].', what: 'Sliding log drops old timestamps.', why: 'Exact limiting over any window of length w.', how: 'Retry when the oldest kept request leaves the window.' },
    { src: '/** Tokens are stored multiplied by w so refills stay whole numbers: one token = w units, refill = limit units per ms. */', what: 'Integer token arithmetic.', why: 'Floating-point refills drift and make tests flaky.', how: 'Capacity limit × w units; each request costs w.' },
    { src: 'if (this.last !== null) this.units = Math.min(this.limit * this.w, this.units + (at - this.last) * this.limit);', what: 'Refill for the time elapsed, capped at capacity.', why: 'Tokens accrue continuously, not in steps.', how: 'Lazy: computed when a request arrives.' },
    { src: "if (at < entry.last) throw new Error(`Time went backwards for ${client}`);", what: 'Times must not go backwards per client.', why: 'All three algorithms assume non-decreasing time.', how: 'Treated as invalid input.' },
  ],
  sample: [cfg('bucket'), req('a', 0), req('a', 0), req('a', 100)],
  cases: [
    { name: 'token bucket refills continuously', kind: 'example', input: [cfg('bucket'), req('a', 0), req('a', 0), req('a', 100), req('a', 500), req('a', 1500), req('b', 1500)], expected: ['bucket: 2 per 1000 ms', 'a@0: allowed (remaining 1)', 'a@0: allowed (remaining 0)', 'a@100: rejected (retry in 400 ms)', 'a@500: allowed (remaining 0)', 'a@1500: allowed (remaining 1)', 'b@1500: allowed (remaining 1)'], why: 'One token per 500 ms; clients are independent.' },
    { name: 'fixed window allows a burst at the boundary', kind: 'edge', input: [cfg('fixed'), req('a', 900), req('a', 950), req('a', 999), req('a', 1000), req('a', 1050)], expected: ['fixed: 2 per 1000 ms', 'a@900: allowed (remaining 1)', 'a@950: allowed (remaining 0)', 'a@999: rejected (retry in 1 ms)', 'a@1000: allowed (remaining 1)', 'a@1050: allowed (remaining 0)'], why: 'Four requests pass within 150 ms — the known weakness of fixed windows.' },
    { name: 'sliding log rejects the same burst', kind: 'failure', input: [cfg('sliding'), req('a', 900), req('a', 950), req('a', 1000), req('a', 1050), req('a', 1900)], expected: ['sliding: 2 per 1000 ms', 'a@900: allowed (remaining 1)', 'a@950: allowed (remaining 0)', 'a@1000: rejected (retry in 900 ms)', 'a@1050: rejected (retry in 850 ms)', 'a@1900: allowed (remaining 0)'], why: 'Any 1000 ms window holds at most 2 requests.' },
  ],
  invalid: [
    { name: 'time travel', input: [cfg('fixed'), req('a', 100), req('a', 50)], error: 'Time went backwards', why: 'Algorithms assume ordered time.' },
    { name: 'unknown algorithm', input: [{ op: 'config', algorithm: 'leaky', limit: 1, windowMs: 1 }], error: 'Unknown algorithm', why: 'Only three are implemented.' },
    { name: 'zero limit', input: [{ op: 'config', algorithm: 'fixed', limit: 0, windowMs: 1000 }], error: 'positive whole numbers', why: 'A limit of zero blocks everything.' },
  ],
  edgeCases: ['A request exactly at a window boundary.', 'A request exactly w ms after the oldest logged one (it has left the window).', 'Long idle time (bucket caps at capacity).', 'Many clients (memory per client).'],
  extensions: ['Sliding-window counter (two fixed windows weighted) for O(1) memory with near-exact limits.', 'Per-route and per-plan limits.', 'Evicting idle clients from memory.'],
  alternatives: [
    { name: 'Leaky bucket (queue drained at a fixed rate)', tradeoff: 'Smooth output rate; adds queueing delay instead of rejecting.' },
    { name: 'Sliding-window counter', tradeoff: 'Constant memory, small approximation error.' },
  ],
  tradeoffs: [
    { decision: 'Time', chose: 'Passed in', gaveUp: 'Convenience of reading the clock inside.' },
    { decision: 'Exactness vs memory', chose: 'Offer all three', gaveUp: 'One simple default for everyone.' },
  ],
  hints: ['How would you test a limiter that depends on the current time?', 'Draw four requests at 900, 950, 1000 and 1050 ms with a limit of 2 per second. Which algorithms let all through?', 'An algorithm interface with three implementations, a factory per client, time as a parameter, and integer token arithmetic.'],
  rubric: [
    { dimension: 'Algorithms', weak: 'One, unexplained.', solid: 'Two compared.', strong: 'Three, with boundary behaviour demonstrated.' },
    { dimension: 'Testability', weak: 'Reads the clock.', solid: 'Injectable clock.', strong: 'Time as input; deterministic cases.' },
    { dimension: 'Correctness', weak: 'Float drift, off-by-one windows.', solid: 'Mostly right.', strong: 'Integer arithmetic and stated interval ends.' },
    { dimension: 'Isolation', weak: 'Global counter.', solid: 'Per client.', strong: 'Per client via a factory; memory considered.' },
  ],
  requirementChanges: [
    { change: 'Different limits for free and paid clients.', impact: 'The factory needs the client’s plan.', response: 'Factory.create(client) looks up the plan and builds a limiter with that plan’s limit.' },
    { change: 'Callers want to wait instead of being rejected.', impact: 'A blocking/queued mode.', response: 'A wrapper that uses retryInMs to schedule the request, with a maximum wait.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Token bucket, 2 per 1000 ms, empty at t=0. At t=300, how long to wait?', options: ['200 ms', '500 ms', '700 ms'], answer: 0, why: '300 ms refilled 0.6 of a token; 0.4 more takes 200 ms.' },
    { competency: 'conceptual', prompt: 'Why can a fixed window let through twice the limit?', answer: 'A burst at the end of one window and another at the start of the next both fit their own windows, yet fall within one window-length of each other.', why: 'Boundary effect.' },
  ],
};
