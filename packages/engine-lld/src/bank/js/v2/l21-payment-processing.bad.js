// Planted bug: the blocklist check is placed after the cap check, so a flagged customer's oversized payment is refused for the wrong reason.
// Payment Processing (lld-21), v2: requirement change "Block payments from a list of flagged customers."
// A BlocklistCheck is placed first in the existing chain; the other checks are unchanged.
// Gateways are pluggable, risk checks form a chain, and an idempotency key never charges twice.

class Payment {
  constructor(id, customer, amount, method, failure) {
    this.id = id;
    this.customer = customer;
    this.amount = amount;
    this.method = method;
    this.failure = failure;
    this.refunded = 0;
    this.status = failure === null ? 'captured' : 'failed';
  }
  refundable() {
    return this.status === 'failed' ? 0 : this.amount - this.refunded;
  }
  describe() {
    return this.failure === null ? `captured ${this.amount} via ${this.method}` : `failed (${this.failure})`;
  }
}

class CardGateway {
  charge(_customer, amount) {
    return amount > 50000 ? 'card declined: over limit 50000' : null;
  }
  refund() {
    // The card network credits the card; nothing to track here.
  }
}

class UpiGateway {
  charge() {
    return null;
  }
  refund() {
    // Credited to the payer's bank account by the network.
  }
}

class WalletGateway {
  constructor() {
    this.balances = new Map();
  }
  topUp(customer, amount) {
    const next = (this.balances.get(customer) ?? 0) + amount;
    this.balances.set(customer, next);
    return next;
  }
  charge(customer, amount) {
    const balance = this.balances.get(customer) ?? 0;
    if (balance < amount) return `wallet declined: balance ${balance} < ${amount}`;
    this.balances.set(customer, balance - amount);
    return null;
  }
  refund(customer, amount) {
    this.topUp(customer, amount);
  }
}

class GatewayRegistry {
  constructor() {
    this.wallet = new WalletGateway();
    this.byMethod = new Map([
      ['card', new CardGateway()],
      ['upi', new UpiGateway()],
      ['wallet', this.wallet],
    ]);
    this.down = new Set();
  }
  get(method) {
    const gateway = this.byMethod.get(method);
    if (gateway === undefined) throw new Error(`Unknown method ${method}`);
    return gateway;
  }
  setDown(method, down) {
    this.get(method);
    if (down) this.down.add(method);
    else this.down.delete(method);
  }
  isDown(method) {
    return this.down.has(method);
  }
}

/** Chain of Responsibility: each check may refuse; otherwise it passes the request on. */
class PaymentCheck {
  constructor() {
    this.next = null;
  }
  then(next) {
    this.next = next;
    return next;
  }
  check(req) {
    return this.reason(req) ?? this.next?.check(req) ?? null;
  }
}

class CapCheck extends PaymentCheck {
  reason(req) {
    return req.amount > 100000 ? `${req.amount} exceeds the 100000 single-payment cap` : null;
  }
}

class VelocityCheck extends PaymentCheck {
  constructor(attempts) {
    super();
    this.attempts = attempts;
  }
  reason(req) {
    return this.attempts(req.customer) >= 3 ? `${req.customer} reached 3 payment attempts` : null;
  }
}

class BlocklistCheck extends PaymentCheck {
  constructor() {
    super();
    this.flagged = new Set();
  }
  flag(customer) {
    this.flagged.add(customer);
  }
  reason(req) {
    return this.flagged.has(req.customer) ? `${req.customer} is blocked` : null;
  }
}

class PaymentProcessor {
  constructor(gateways) {
    this.gateways = gateways;
    this.payments = [];
    this.keys = new Map();
    this.blocklist = new BlocklistCheck();
    this.checks = new CapCheck();
    this.checks.then(this.blocklist).then(new VelocityCheck((c) => this.payments.filter((p) => p.customer === c).length));
  }

  pay(key, customer, amount, method) {
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const gateway = this.gateways.get(method);
    const fingerprint = `${customer}|${amount}|${method}`;
    const earlier = this.keys.get(key);
    if (earlier !== undefined) {
      if (earlier.fingerprint !== fingerprint) return `refused: key ${key} was used for a different payment`;
      return `${earlier.payment.id}: replay — ${earlier.payment.describe()}`;
    }
    const refusal = this.checks.check({ customer, amount });
    if (refusal !== null) return `refused: ${refusal}`;
    const failure = this.gateways.isDown(method) ? `${method} unavailable` : gateway.charge(customer, amount);
    const payment = new Payment(`P${this.payments.length + 1}`, customer, amount, method, failure);
    this.payments.push(payment);
    this.keys.set(key, { fingerprint, payment });
    return `${payment.id}: ${payment.describe()}`;
  }

  flag(customer) {
    if (typeof customer !== 'string' || customer === '') throw new Error('Name the customer to flag');
    this.blocklist.flag(customer);
    return `${customer} flagged`;
  }

  refund(id, amount) {
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const p = this.find(id);
    if (p.status === 'failed') return `refused: ${id} was not captured`;
    if (amount > p.refundable()) return `refused: ${id} has only ${p.refundable()} refundable`;
    this.gateways.get(p.method).refund(p.customer, amount);
    p.refunded += amount;
    const left = p.refundable();
    p.status = left === 0 ? 'refunded' : 'partially refunded';
    return `${id}: refunded ${amount} (${left === 0 ? 'fully refunded' : `${left} left`})`;
  }

  status(id) {
    const p = this.find(id);
    if (p.failure !== null) return `${id}: failed — ${p.failure}`;
    return `${id}: ${p.status} — captured ${p.amount}, refunded ${p.refunded}`;
  }

  find(id) {
    const p = this.payments.find((x) => x.id === id);
    if (p === undefined) throw new Error(`Unknown payment ${id}`);
    return p;
  }
}

function simulate(script) {
  const gateways = new GatewayRegistry();
  const processor = new PaymentProcessor(gateways);
  return script.map((o) => {
    switch (o.op) {
      case 'wallet':
        if (!Number.isInteger(o.amount) || o.amount < 0) throw new Error('Top-up must be a whole number of at least 0');
        return `${o.customer} wallet ${gateways.wallet.topUp(o.customer, o.amount)}`;
      case 'outage':
        gateways.setDown(o.method, o.down);
        return `${o.method} ${o.down ? 'down' : 'up'}`;
      case 'pay':
        return processor.pay(o.key, o.customer, o.amount, o.method);
      case 'flag':
        return processor.flag(o.customer);
      case 'refund':
        return processor.refund(o.payment, o.amount);
      case 'status':
        return processor.status(o.payment);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
