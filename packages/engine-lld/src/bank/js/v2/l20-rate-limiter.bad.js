// Planted bug: the factory forgets the client's plan for the sliding log and builds it with the default limit.
// Rate Limiter (lld-20), v2: requirement change "Different limits for free and paid clients."
// The factory looks up the client's plan; the algorithms are unchanged.
// Time is passed in, never read from a clock, so every decision is exact and testable.

class Decision {
  constructor(allowed, remaining, retryInMs) {
    this.allowed = allowed;
    this.remaining = remaining;
    this.retryInMs = retryInMs;
  }
  toString() {
    return this.allowed ? `allowed (remaining ${this.remaining})` : `rejected (retry in ${this.retryInMs} ms)`;
  }
}

class FixedWindow {
  constructor(limit, w) {
    this.limit = limit;
    this.w = w;
    this.window = -1;
    this.count = 0;
  }
  tryAcquire(at) {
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

class SlidingLog {
  constructor(limit, w) {
    this.limit = limit;
    this.w = w;
    this.log = [];
  }
  tryAcquire(at) {
    // Keep only requests inside the last w milliseconds: (at - w, at].
    while (this.log.length > 0 && (this.log[0] ?? 0) <= at - this.w) this.log.shift();
    if (this.log.length >= this.limit) return new Decision(false, 0, (this.log[0] ?? at) + this.w - at);
    this.log.push(at);
    return new Decision(true, this.limit - this.log.length, 0);
  }
}

/** Tokens are stored multiplied by w so refills stay whole numbers: one token = w units, refill = limit units per ms. */
class TokenBucket {
  constructor(limit, w) {
    this.limit = limit;
    this.w = w;
    this.units = limit * w;
    this.last = null;
  }
  tryAcquire(at) {
    if (this.last !== null) this.units = Math.min(this.limit * this.w, this.units + (at - this.last) * this.limit);
    this.last = at;
    if (this.units < this.w) return new Decision(false, 0, Math.ceil((this.w - this.units) / this.limit));
    this.units -= this.w;
    return new Decision(true, Math.floor(this.units / this.w), 0);
  }
}

class LimiterFactory {
  constructor(algorithm, limit, windowMs) {
    this.algorithm = algorithm;
    this.limit = limit;
    this.windowMs = windowMs;
    if (!['fixed', 'sliding', 'bucket'].includes(algorithm)) throw new Error(`Unknown algorithm ${algorithm}`);
    if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowMs) || windowMs < 1) throw new Error('Limit and window must be positive whole numbers');
    this.plans = new Map();
  }
  setPlan(client, limit) {
    if (!Number.isInteger(limit) || limit < 1) throw new Error('Limit and window must be positive whole numbers');
    this.plans.set(client, limit);
  }
  create(client) {
    const limit = this.plans.get(client) ?? this.limit;
    if (this.algorithm === 'fixed') return new FixedWindow(limit, this.windowMs);
    if (this.algorithm === 'sliding') return new SlidingLog(this.limit, this.windowMs);
    return new TokenBucket(limit, this.windowMs);
  }
}

class RateLimiter {
  constructor(factory) {
    this.factory = factory;
    this.perClient = new Map();
  }
  request(client, at) {
    let entry = this.perClient.get(client);
    if (entry === undefined) {
      entry = { limiter: this.factory.create(client), last: at };
      this.perClient.set(client, entry);
    }
    if (at < entry.last) throw new Error(`Time went backwards for ${client}`);
    entry.last = at;
    return `${client}@${at}: ${entry.limiter.tryAcquire(at).toString()}`;
  }
  plan(client, limit) {
    if (this.perClient.has(client)) throw new Error(`Plan must be set before ${client}'s first request`);
    this.factory.setPlan(client, limit);
    return `${client}: ${limit} per ${this.factory.windowMs} ms`;
  }
}

function simulate(script) {
  let rl = null;
  return script.map((o) => {
    switch (o.op) {
      case 'config':
        rl = new RateLimiter(new LimiterFactory(o.algorithm, o.limit, o.windowMs));
        return `${o.algorithm}: ${o.limit} per ${o.windowMs} ms`;
      case 'request':
        if (rl === null) throw new Error('Configure the limiter first');
        return rl.request(o.client, o.at);
      case 'plan':
        if (rl === null) throw new Error('Configure the limiter first');
        return rl.plan(o.client, o.limit);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
