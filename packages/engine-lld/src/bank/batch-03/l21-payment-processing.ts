import { lldCredit, t, type LldProblem } from '../types.js';

export type PayOp =
  | { readonly op: 'wallet'; readonly customer: string; readonly amount: number }
  | { readonly op: 'outage'; readonly method: string; readonly down: boolean }
  | { readonly op: 'pay'; readonly key: string; readonly customer: string; readonly amount: number; readonly method: string }
  | { readonly op: 'refund'; readonly payment: string; readonly amount: number }
  | { readonly op: 'status'; readonly payment: string };

type Status = 'captured' | 'partially refunded' | 'refunded' | 'failed';

class Payment {
  status: Status;
  refunded = 0;
  constructor(
    readonly id: string,
    readonly customer: string,
    readonly amount: number,
    readonly method: string,
    readonly failure: string | null,
  ) {
    this.status = failure === null ? 'captured' : 'failed';
  }
  refundable(): number {
    return this.status === 'failed' ? 0 : this.amount - this.refunded;
  }
  describe(): string {
    return this.failure === null ? `captured ${String(this.amount)} via ${this.method}` : `failed (${this.failure})`;
  }
}

/** A payment provider. charge returns null when approved, or the decline reason. */
interface PaymentGateway {
  charge(customer: string, amount: number): string | null;
  refund(customer: string, amount: number): void;
}

class CardGateway implements PaymentGateway {
  charge(_customer: string, amount: number): string | null {
    return amount > 50000 ? 'card declined: over limit 50000' : null;
  }
  refund(): void {
    // The card network credits the card; nothing to track here.
  }
}

class UpiGateway implements PaymentGateway {
  charge(): string | null {
    return null;
  }
  refund(): void {
    // Credited to the payer's bank account by the network.
  }
}

class WalletGateway implements PaymentGateway {
  private readonly balances = new Map<string, number>();
  topUp(customer: string, amount: number): number {
    const next = (this.balances.get(customer) ?? 0) + amount;
    this.balances.set(customer, next);
    return next;
  }
  charge(customer: string, amount: number): string | null {
    const balance = this.balances.get(customer) ?? 0;
    if (balance < amount) return `wallet declined: balance ${String(balance)} < ${String(amount)}`;
    this.balances.set(customer, balance - amount);
    return null;
  }
  refund(customer: string, amount: number): void {
    this.topUp(customer, amount);
  }
}

class GatewayRegistry {
  readonly wallet = new WalletGateway();
  private readonly byMethod = new Map<string, PaymentGateway>([
    ['card', new CardGateway()],
    ['upi', new UpiGateway()],
    ['wallet', this.wallet],
  ]);
  private readonly down = new Set<string>();
  get(method: string): PaymentGateway {
    const gateway = this.byMethod.get(method);
    if (gateway === undefined) throw new Error(`Unknown method ${method}`);
    return gateway;
  }
  setDown(method: string, down: boolean): void {
    this.get(method);
    if (down) this.down.add(method);
    else this.down.delete(method);
  }
  isDown(method: string): boolean {
    return this.down.has(method);
  }
}

interface PayRequest {
  readonly customer: string;
  readonly amount: number;
}

/** Chain of Responsibility: each check may refuse; otherwise it passes the request on. */
abstract class PaymentCheck {
  private next: PaymentCheck | null = null;
  then(next: PaymentCheck): PaymentCheck {
    this.next = next;
    return next;
  }
  check(req: PayRequest): string | null {
    return this.reason(req) ?? this.next?.check(req) ?? null;
  }
  protected abstract reason(req: PayRequest): string | null;
}

class CapCheck extends PaymentCheck {
  protected override reason(req: PayRequest): string | null {
    return req.amount > 100000 ? `${String(req.amount)} exceeds the 100000 single-payment cap` : null;
  }
}

class VelocityCheck extends PaymentCheck {
  constructor(private readonly attempts: (customer: string) => number) {
    super();
  }
  protected override reason(req: PayRequest): string | null {
    return this.attempts(req.customer) >= 3 ? `${req.customer} reached 3 payment attempts` : null;
  }
}

class PaymentProcessor {
  private readonly payments: Payment[] = [];
  private readonly keys = new Map<string, { fingerprint: string; payment: Payment }>();
  private readonly checks: PaymentCheck = new CapCheck();
  constructor(readonly gateways: GatewayRegistry) {
    this.checks.then(new VelocityCheck((c) => this.payments.filter((p) => p.customer === c).length));
  }

  pay(key: string, customer: string, amount: number, method: string): string {
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const gateway = this.gateways.get(method);
    const fingerprint = `${customer}|${String(amount)}|${method}`;
    const earlier = this.keys.get(key);
    if (earlier !== undefined) {
      if (earlier.fingerprint !== fingerprint) return `refused: key ${key} was used for a different payment`;
      return `${earlier.payment.id}: replay — ${earlier.payment.describe()}`;
    }
    const refusal = this.checks.check({ customer, amount });
    if (refusal !== null) return `refused: ${refusal}`;
    const failure = this.gateways.isDown(method) ? `${method} unavailable` : gateway.charge(customer, amount);
    const payment = new Payment(`P${String(this.payments.length + 1)}`, customer, amount, method, failure);
    this.payments.push(payment);
    this.keys.set(key, { fingerprint, payment });
    return `${payment.id}: ${payment.describe()}`;
  }

  refund(id: string, amount: number): string {
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const p = this.find(id);
    if (p.status === 'failed') return `refused: ${id} was not captured`;
    if (amount > p.refundable()) return `refused: ${id} has only ${String(p.refundable())} refundable`;
    this.gateways.get(p.method).refund(p.customer, amount);
    p.refunded += amount;
    const left = p.refundable();
    p.status = left === 0 ? 'refunded' : 'partially refunded';
    return `${id}: refunded ${String(amount)} (${left === 0 ? 'fully refunded' : `${String(left)} left`})`;
  }

  status(id: string): string {
    const p = this.find(id);
    if (p.failure !== null) return `${id}: failed — ${p.failure}`;
    return `${id}: ${p.status} — captured ${String(p.amount)}, refunded ${String(p.refunded)}`;
  }

  private find(id: string): Payment {
    const p = this.payments.find((x) => x.id === id);
    if (p === undefined) throw new Error(`Unknown payment ${id}`);
    return p;
  }
}

function simulate(ops: ReadonlyArray<PayOp>): string[] {
  const gateways = new GatewayRegistry();
  const processor = new PaymentProcessor(gateways);
  return ops.map((o) => {
    switch (o.op) {
      case 'wallet':
        if (!Number.isInteger(o.amount) || o.amount < 0) throw new Error('Top-up must be a whole number of at least 0');
        return `${o.customer} wallet ${String(gateways.wallet.topUp(o.customer, o.amount))}`;
      case 'outage':
        gateways.setDown(o.method, o.down);
        return `${o.method} ${o.down ? 'down' : 'up'}`;
      case 'pay':
        return processor.pay(o.key, o.customer, o.amount, o.method);
      case 'refund':
        return processor.refund(o.payment, o.amount);
      case 'status':
        return processor.status(o.payment);
    }
  });
}

const source = { number: 21, title: 'Payment Processing', level: 'Intermediate', origin: 'owner-brief' } as const;
const pay = (key: string, customer: string, amount: number, method: string): PayOp => ({ op: 'pay', key, customer, amount, method });
const refund = (payment: string, amount: number): PayOp => ({ op: 'refund', payment, amount });
const status = (payment: string): PayOp => ({ op: 'status', payment });

export const l21: LldProblem<ReadonlyArray<PayOp>, string[]> = {
  id: 'lld-21',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD payment processing', url: 'https://www.techinterview.org/post/3233468382/lld-payment-processing/' },
    { label: 'low-level-design-primer — questions list (payment prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
  ]),
  statement:
    'Design the payment module of a shop: customers pay by card, UPI or wallet through pluggable gateways; a retried request with the same idempotency key must never charge twice; risk checks (a single-payment cap and an attempt limit) can refuse a payment; gateways can decline or be down; captured payments can be refunded partly or fully, never beyond what was captured.',
  functional: [
    'Pay by card, UPI or wallet.',
    'Idempotency: the same key and request returns the original outcome without charging again.',
    'Risk checks run in order and can refuse a payment.',
    'Record declines and outages as failed payments.',
    'Partial and full refunds up to the captured amount.',
    'Show a payment’s status.',
  ],
  nonFunctional: ['A new payment method is one new gateway class.', 'A new risk rule is one new check in the chain.', 'Money is whole units (paise), never floating point.'],
  clarifying: [
    { question: 'Same key, different amount?', assumption: 'Refused: a key identifies exactly one request.' },
    { question: 'Do failed attempts count towards the attempt limit?', assumption: 'Yes — every attempt that reached a gateway counts; refusals by checks do not.' },
    { question: 'Authorise-then-capture or capture at once?', assumption: 'Capture at once here; two-step capture is an extension.' },
    { question: 'Where do refunds go?', assumption: 'Back through the gateway that took the money (wallet refunds raise the balance).' },
  ],
  entities: [
    { name: 'PaymentProcessor', responsibility: 'Entry point: idempotency, checks, gateway call, refunds.' },
    { name: 'Payment', responsibility: 'One attempt: amount, method, failure reason, refunded so far, status.' },
    { name: 'PaymentGateway', responsibility: 'Charges and refunds through one provider.' },
    { name: 'CardGateway', responsibility: 'Declines amounts over the card limit.' },
    { name: 'UpiGateway', responsibility: 'Approves when the network is up.' },
    { name: 'WalletGateway', responsibility: 'Holds balances; declines when the balance is short.' },
    { name: 'GatewayRegistry', responsibility: 'Maps a method to its gateway and tracks outages.' },
    { name: 'PaymentCheck', responsibility: 'One link in the risk chain.' },
    { name: 'CapCheck', responsibility: 'Refuses a single payment over the cap.' },
    { name: 'VelocityCheck', responsibility: 'Refuses a customer’s fourth attempt.' },
  ],
  relationships: [
    { from: 'PaymentProcessor', to: 'Payment', kind: 'composition', multiplicity: '1 → 0..*', why: 'The processor owns the payment records.' },
    { from: 'PaymentProcessor', to: 'GatewayRegistry', kind: 'association', multiplicity: '1 → 1', why: 'Looks up a gateway per method.' },
    { from: 'PaymentProcessor', to: 'PaymentCheck', kind: 'association', multiplicity: '1 → 1 (head of chain)', why: 'Runs the risk chain before charging.' },
    { from: 'GatewayRegistry', to: 'PaymentGateway', kind: 'aggregation', multiplicity: '1 → 3', why: 'One gateway per payment method.' },
    { from: 'CardGateway', to: 'PaymentGateway', kind: 'realization', multiplicity: '', why: 'One provider.' },
    { from: 'UpiGateway', to: 'PaymentGateway', kind: 'realization', multiplicity: '', why: 'One provider.' },
    { from: 'WalletGateway', to: 'PaymentGateway', kind: 'realization', multiplicity: '', why: 'One provider.' },
    { from: 'CapCheck', to: 'PaymentCheck', kind: 'inheritance', multiplicity: '', why: 'One risk rule in the chain.' },
    { from: 'VelocityCheck', to: 'PaymentCheck', kind: 'inheritance', multiplicity: '', why: 'One risk rule in the chain.' },
  ],
  model: {
    types: [
      t('proc', 'PaymentProcessor', 'class', ['pay:payment', 'refund:refund', 'status:query', '-find:lookup'], [['payments', 'pay'], ['gateways', 'reg'], ['checks', 'chk']]),
      t('pay', 'Payment', 'class', ['refundable:refund', 'describe:query']),
      t('gw', 'PaymentGateway', 'interface', ['charge:payment', 'refund:refund']),
      t('card', 'CardGateway', 'class', ['charge:payment', 'refund:refund'], [], ['gw']),
      t('upi', 'UpiGateway', 'class', ['charge:payment', 'refund:refund'], [], ['gw']),
      t('wal', 'WalletGateway', 'class', ['charge:payment', 'refund:refund', 'topUp:balance'], [], ['gw']),
      t('reg', 'GatewayRegistry', 'class', ['get:lookup', 'setDown:outage', 'isDown:outage'], [['byMethod', 'gw'], ['wallet', 'wal']]),
      t('chk', 'PaymentCheck', 'abstract', ['check:risk', 'then:risk', '-reason:risk']),
      t('cap', 'CapCheck', 'class', ['-reason:risk'], [], ['chk']),
      t('vel', 'VelocityCheck', 'class', ['-reason:risk'], [], ['chk']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'PaymentGateway with card, UPI and wallet', why: 'The processor’s flow is the same for every method; only how money moves differs.' },
    { name: 'Chain of Responsibility', where: 'PaymentCheck → CapCheck → VelocityCheck', why: 'Risk rules are added, removed and reordered often; each rule stays small and the first refusal wins.' },
    { name: 'Registry', where: 'GatewayRegistry', why: 'One place maps methods to gateways and knows which are down.' },
  ],
  simulate,
  code: [
    { src: 'charge(customer: string, amount: number): string | null;', what: 'Gateways answer with a decline reason or null.', why: 'A decline is an expected outcome, not an exception.', how: 'The processor records it on a failed Payment.' },
    { src: 'return this.reason(req) ?? this.next?.check(req) ?? null;', what: 'The whole chain in one line.', why: 'First refusal wins; otherwise pass it on.', how: 'Order is set when the chain is built.' },
    { src: 'if (earlier.fingerprint !== fingerprint) return `refused: key ${key} was used for a different payment`;', what: 'A key may not be reused for a different request.', why: 'Otherwise a client bug could silently return the wrong payment.', how: 'The fingerprint is customer, amount and method.' },
    { src: 'return `${earlier.payment.id}: replay — ${earlier.payment.describe()}`;', what: 'A retry returns the stored outcome.', why: 'Network retries must never charge twice.', how: 'Checked before risk checks so a replay does not count as an attempt.' },
    { src: "const failure = this.gateways.isDown(method) ? `${method} unavailable` : gateway.charge(customer, amount);", what: 'Outages and declines both become failed payments.', why: 'The customer and support both need a record of the attempt.', how: 'The gateway is not called while it is down.' },
    { src: 'if (amount > p.refundable()) return `refused: ${id} has only ${String(p.refundable())} refundable`;', what: 'Refunds never exceed what is left.', why: 'Multiple partial refunds must add up correctly.', how: 'refundable = captured − refunded.' },
  ],
  sample: [{ op: 'wallet', customer: 'ana', amount: 400 }, pay('k1', 'ana', 300, 'wallet'), refund('P1', 100)],
  cases: [
    {
      name: 'card and wallet payments, partial refund to wallet',
      kind: 'example',
      input: [{ op: 'wallet', customer: 'ana', amount: 400 }, pay('k1', 'ana', 500, 'card'), pay('k2', 'ana', 300, 'wallet'), refund('P2', 100), status('P2'), { op: 'wallet', customer: 'ana', amount: 0 }],
      expected: ['ana wallet 400', 'P1: captured 500 via card', 'P2: captured 300 via wallet', 'P2: refunded 100 (200 left)', 'P2: partially refunded — captured 300, refunded 100', 'ana wallet 200'],
      why: 'Wallet 400 − 300 + 100 refund = 200.',
    },
    {
      name: 'idempotent retry and full refund',
      kind: 'edge',
      input: [pay('k1', 'bo', 200, 'upi'), pay('k1', 'bo', 200, 'upi'), pay('k1', 'bo', 250, 'upi'), refund('P1', 200), refund('P1', 1), status('P1')],
      expected: ['P1: captured 200 via upi', 'P1: replay — captured 200 via upi', 'refused: key k1 was used for a different payment', 'P1: refunded 200 (fully refunded)', 'refused: P1 has only 0 refundable', 'P1: refunded — captured 200, refunded 200'],
      why: 'The retry returns P1 without charging; a different request under the same key is refused.',
    },
    {
      name: 'outage, declines, cap and attempt limit',
      kind: 'failure',
      input: [
        { op: 'outage', method: 'upi', down: true },
        pay('k1', 'cy', 100, 'upi'),
        pay('k2', 'cy', 300, 'wallet'),
        pay('k3', 'cy', 60000, 'card'),
        pay('k4', 'cy', 150000, 'card'),
        pay('k5', 'cy', 100, 'card'),
        refund('P1', 10),
        { op: 'outage', method: 'upi', down: false },
      ],
      expected: [
        'upi down',
        'P1: failed (upi unavailable)',
        'P2: failed (wallet declined: balance 0 < 300)',
        'P3: failed (card declined: over limit 50000)',
        'refused: 150000 exceeds the 100000 single-payment cap',
        'refused: cy reached 3 payment attempts',
        'refused: P1 was not captured',
        'upi up',
      ],
      why: 'Three failed attempts still count; the cap check runs first in the chain, so k4 gets the cap message.',
    },
    {
      name: 'retries after an outage replay the stored outcome',
      kind: 'edge',
      input: [{ op: 'outage', method: 'upi', down: true }, pay('k1', 'dee', 100, 'upi'), { op: 'outage', method: 'upi', down: false }, pay('k1', 'dee', 100, 'upi'), pay('k2', 'dee', 100, 'upi'), pay('k2', 'dee', 100, 'upi'), pay('k2', 'dee', 100, 'upi'), pay('k3', 'dee', 50, 'card'), status('P1')],
      expected: ['upi down', 'P1: failed (upi unavailable)', 'upi up', 'P1: replay — failed (upi unavailable)', 'P2: captured 100 via upi', 'P2: replay — captured 100 via upi', 'P2: replay — captured 100 via upi', 'P3: captured 50 via card', 'P1: failed — upi unavailable'],
      why: 'A key is bound to its first outcome, even a failure, so a retry after recovery must use a new key; two duplicate retries charge nothing and use no attempts, so the third real payment is still allowed.',
    },
  ],
  invalid: [
    { name: 'unknown method', input: [pay('k1', 'ana', 10, 'cheque')], error: 'Unknown method', why: 'Only three gateways are registered.' },
    { name: 'fractional amount', input: [pay('k1', 'ana', 10.5, 'card')], error: 'positive whole number', why: 'Money is whole units.' },
    { name: 'unknown payment', input: [refund('P9', 10)], error: 'Unknown payment', why: 'No such record.' },
  ],
  edgeCases: ['A retry with the same key after the first attempt finished, even after it failed: the stored outcome is replayed, and replays do not count as attempts. (Here every call finishes before the next starts, so a retry cannot arrive while the first attempt is still in progress; that needs the pending-state extension below.)', 'A refund while the gateway is down.', 'Two partial refunds that together equal the capture.', 'A decline after the wallet was topped up in between (a new key is a new attempt).'],
  extensions: ['Authorise now, capture at shipping, void if cancelled.', 'Fallback to a second card gateway when the first is down.', 'Webhooks from gateways that confirm payments asynchronously.', 'Ledger entries (double-entry) for every movement.', 'Concurrent requests: record the key as PENDING atomically (a unique insert) before calling the gateway, answer a second request with the same key "in progress, retry later" instead of charging, store the outcome when the gateway answers, and after a crash resolve a stale PENDING key by asking the gateway for that key before allowing a new charge.'],
  alternatives: [
    { name: 'Exceptions for declines', tradeoff: 'Less code at call sites, but declines are normal results and get lost in error handling.' },
    { name: 'One big validate() method', tradeoff: 'Simple at first; every new rule edits the same function and ordering becomes implicit.' },
  ],
  tradeoffs: [
    { decision: 'Idempotency scope', chose: 'Key + request fingerprint', gaveUp: 'Allowing a client to “correct” a request under the same key.' },
    { decision: 'Failed attempts', chose: 'Stored as payments', gaveUp: 'A cleaner list of only successful payments.' },
  ],
  hints: [
    'The client times out and retries. What stops a second charge?',
    'List the reasons a payment can be refused before reaching a gateway. How will a sixth reason be added?',
    'A gateway interface per method, an idempotency map from key to (fingerprint, payment), a chain of checks, and a refundable amount per payment.',
  ],
  rubric: [
    { dimension: 'Idempotency', weak: 'Absent.', solid: 'Key returns the stored result.', strong: 'Key plus fingerprint; replays not counted as attempts.' },
    { dimension: 'Extensibility', weak: 'Switch on method everywhere.', solid: 'Gateway interface.', strong: 'Gateways and risk checks both pluggable.' },
    { dimension: 'Failure handling', weak: 'Declines throw or vanish.', solid: 'Declines recorded.', strong: 'Outages, declines and refusals distinguished.' },
    { dimension: 'Refund correctness', weak: 'Refund any amount.', solid: 'Capped.', strong: 'Partial refunds tracked with a status machine.' },
  ],
  requirementChanges: [
    { change: 'Add net banking.', impact: 'A new method.', response: 'One NetBankingGateway registered under "netbanking"; nothing else changes.' },
    { change: 'Block payments from a list of flagged customers.', impact: 'A new risk rule.', response: 'A BlocklistCheck placed first in the chain.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Wallet 500. Pay 300 (k1), refund 300, then pay 300 with k1 again. Wallet balance?', options: ['200', '500', '−100'], answer: 1, why: 'The second k1 is a replay: no new charge. 500 − 300 + 300 = 500.' },
    { competency: 'diagnostic', prompt: 'A customer was charged twice after a timeout. Which part of the design was missing or bypassed?', answer: 'The idempotency key check — the retry was treated as a new request.', why: 'Retries are the main source of double charges.' },
  ],
};
