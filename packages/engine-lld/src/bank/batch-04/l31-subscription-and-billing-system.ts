import { lldCredit, t, type LldProblem } from '../types.js';

export type BillingOp =
  | { readonly op: 'plan'; readonly id: string; readonly price: number }
  | { readonly op: 'coupon'; readonly code: string; readonly percent: number; readonly cycles: number }
  | { readonly op: 'card'; readonly customer: string; readonly works: boolean }
  | { readonly op: 'subscribe'; readonly sub: string; readonly customer: string; readonly plan: string; readonly day: number; readonly trialDays: number; readonly coupon?: string }
  | { readonly op: 'upgrade'; readonly sub: string; readonly plan: string; readonly day: number }
  | { readonly op: 'downgrade'; readonly sub: string; readonly plan: string; readonly day: number }
  | { readonly op: 'cancel'; readonly sub: string; readonly day: number }
  | { readonly op: 'reactivate'; readonly sub: string; readonly day: number }
  | { readonly op: 'advance'; readonly day: number };

const PERIOD = 30;

class Plan {
  constructor(readonly id: string, readonly price: number) {}
  costsMoreThan(other: Plan): boolean {
    return this.price > other.price;
  }
}

class Coupon {
  constructor(readonly code: string, readonly percent: number, readonly cycles: number) {}
  apply(amount: number): number {
    return Math.round((amount * (100 - this.percent)) / 100);
  }
}

type SubStatus = 'trialing' | 'active' | 'past_due' | 'suspended' | 'cancelled';

class Subscription {
  status: SubStatus;
  pendingPlan: Plan | null = null;
  cancelAtEnd = false;
  couponLeft: number;
  failures = 0;
  nextRetry = 0;
  due = 0;
  /** The next renewal day. While past due it stays on the missed renewal so the cycle does not drift. */
  periodEnd: number;
  constructor(readonly id: string, readonly customer: string, public plan: Plan, start: number, trialDays: number, readonly coupon: Coupon | null) {
    this.status = trialDays > 0 ? 'trialing' : 'active';
    this.periodEnd = start + (trialDays > 0 ? trialDays : PERIOD);
    this.couponLeft = coupon?.cycles ?? 0;
  }
  /** What the next period costs, with the coupon if it still has cycles left. */
  price(): number {
    return this.coupon !== null && this.couponLeft > 0 ? this.coupon.apply(this.plan.price) : this.plan.price;
  }
  couponNote(): string {
    return this.coupon !== null && this.couponLeft > 0 ? ` (${this.coupon.code} ${String(this.coupon.percent)}%)` : '';
  }
}

interface PaymentGateway {
  charge(customer: string, amount: number): boolean;
}

class CardsOnFile implements PaymentGateway {
  private readonly working = new Map<string, boolean>();
  set(customer: string, works: boolean): void {
    this.working.set(customer, works);
  }
  /** A simulated card either works or declines, whatever the amount. */
  charge(customer: string, _amount: number): boolean {
    return this.working.get(customer) ?? true;
  }
}

/** How a mid-cycle plan change is priced. */
interface ProrationPolicy {
  prorate(oldPrice: number, newPrice: number, daysLeft: number): { readonly charge: number; readonly credit: number };
}

class DailyProration implements ProrationPolicy {
  prorate(oldPrice: number, newPrice: number, daysLeft: number): { readonly charge: number; readonly credit: number } {
    return { charge: Math.round((newPrice * daysLeft) / PERIOD), credit: Math.round((oldPrice * daysLeft) / PERIOD) };
  }
}

/** What happens after failed payments. */
interface DunningPolicy {
  nextRetry(day: number): number;
  exhausted(failures: number): boolean;
}

class FixedRetries implements DunningPolicy {
  constructor(private readonly every: number, private readonly max: number) {}
  nextRetry(day: number): number {
    return day + this.every;
  }
  exhausted(failures: number): boolean {
    return failures >= this.max;
  }
}

class BillingService {
  private readonly plans = new Map<string, Plan>();
  private readonly coupons = new Map<string, Coupon>();
  private readonly subs: Subscription[] = [];
  private clock = 0;
  constructor(readonly cards: CardsOnFile, private readonly proration: ProrationPolicy, private readonly dunning: DunningPolicy) {}

  addPlan(p: Plan): string {
    if (!Number.isInteger(p.price) || p.price < 1) throw new Error('Price must be a positive whole number');
    this.plans.set(p.id, p);
    return `plan ${p.id}: ${String(p.price)} per ${String(PERIOD)} days`;
  }

  addCoupon(c: Coupon): string {
    if (!Number.isInteger(c.percent) || c.percent < 1 || c.percent > 100) throw new Error('Percent must be 1 to 100');
    this.coupons.set(c.code, c);
    return `coupon ${c.code}: ${String(c.percent)}% off for ${String(c.cycles)} cycles`;
  }

  subscribe(id: string, customer: string, planId: string, day: number, trialDays: number, code: string | undefined): string {
    this.at(day);
    if (this.subs.some((s) => s.id === id)) throw new Error(`Duplicate subscription ${id}`);
    const coupon = code === undefined ? null : this.coupons.get(code);
    if (coupon === undefined) throw new Error(`Unknown coupon ${String(code)}`);
    const s = new Subscription(id, customer, this.plan(planId), day, trialDays, coupon);
    if (s.status === 'trialing') {
      this.subs.push(s);
      return `${id}: ${customer} on ${planId}, trial until day ${String(s.periodEnd)}`;
    }
    const amount = s.price();
    const note = s.couponNote();
    if (!this.cards.charge(customer, amount)) return `refused: first payment of ${String(amount)} declined`;
    s.couponLeft = Math.max(0, s.couponLeft - 1);
    this.subs.push(s);
    return `${id}: ${customer} on ${planId}, invoice ${String(amount)} paid${note}, renews day ${String(s.periodEnd)}`;
  }

  upgrade(id: string, planId: string, day: number): string {
    this.at(day);
    const s = this.sub(id);
    const next = this.plan(planId);
    if (s.status !== 'active') return `refused: ${id} is ${s.status}`;
    if (!next.costsMoreThan(s.plan)) return `refused: ${planId} is not an upgrade from ${s.plan.id}; use downgrade`;
    const { charge, credit } = this.proration.prorate(s.plan.price, next.price, s.periodEnd - day);
    const net = charge - credit;
    if (!this.cards.charge(s.customer, net)) return `refused: prorated charge of ${String(net)} declined`;
    const from = s.plan.id;
    s.plan = next;
    return `${id}: ${from} → ${planId} on day ${String(day)}, prorated charge ${String(net)} (${String(charge)} − ${String(credit)} credit)`;
  }

  downgrade(id: string, planId: string, day: number): string {
    this.at(day);
    const s = this.sub(id);
    const next = this.plan(planId);
    if (s.status !== 'active') return `refused: ${id} is ${s.status}`;
    if (!s.plan.costsMoreThan(next)) return `refused: ${planId} is not a downgrade from ${s.plan.id}`;
    // Downgrades wait for the renewal: the customer already paid for this period.
    s.pendingPlan = next;
    return `${id}: moves to ${planId} on day ${String(s.periodEnd)}`;
  }

  cancel(id: string, day: number): string {
    this.at(day);
    const s = this.sub(id);
    if (s.status !== 'active' && s.status !== 'trialing') return `refused: ${id} is ${s.status}`;
    s.cancelAtEnd = true;
    return `${id} cancels at day ${String(s.periodEnd)}`;
  }

  reactivate(id: string, day: number): string {
    this.at(day);
    const s = this.sub(id);
    if (s.status !== 'suspended') return `refused: ${id} is ${s.status}`;
    if (!this.cards.charge(s.customer, s.due)) return `refused: payment of ${String(s.due)} declined`;
    s.status = 'active';
    s.periodEnd = day + PERIOD;
    return `${id} reactivated on day ${String(day)}: paid ${String(s.due)}, renews day ${String(s.periodEnd)}`;
  }

  advance(day: number): string {
    this.at(day, true);
    const out: string[] = [];
    for (let e = this.nextEvent(day); e !== null; e = this.nextEvent(day)) out.push(`day ${String(e.day)}: ${this.process(e.sub, e.day)}`);
    return out.length === 0 ? 'nothing due' : out.join(' | ');
  }

  private nextEvent(limit: number): { sub: Subscription; day: number } | null {
    let best: { sub: Subscription; day: number } | null = null;
    for (const s of this.subs) {
      const d = s.status === 'past_due' ? s.nextRetry : s.status === 'active' || s.status === 'trialing' ? s.periodEnd : null;
      if (d !== null && d <= limit && (best === null || d < best.day)) best = { sub: s, day: d };
    }
    return best;
  }

  private process(s: Subscription, day: number): string {
    if (s.status === 'past_due') {
      s.failures += 1;
      if (this.cards.charge(s.customer, s.due)) {
        s.status = 'active';
        s.periodEnd += PERIOD;
        return `${s.id} retry ${String(s.failures)} paid; renews day ${String(s.periodEnd)}`;
      }
      if (this.dunning.exhausted(s.failures)) {
        s.status = 'suspended';
        return `${s.id} retry ${String(s.failures)} failed; suspended`;
      }
      s.nextRetry = this.dunning.nextRetry(day);
      return `${s.id} retry ${String(s.failures)} failed; retry day ${String(s.nextRetry)}`;
    }
    if (s.cancelAtEnd) {
      s.status = 'cancelled';
      return `${s.id} cancelled`;
    }
    let head = '';
    if (s.pendingPlan !== null) {
      s.plan = s.pendingPlan;
      s.pendingPlan = null;
      head = `now ${s.plan.id}; `;
    }
    const what = s.status === 'trialing' ? 'trial ended; invoice' : 'renewal';
    const amount = s.price();
    const note = s.couponNote();
    if (this.cards.charge(s.customer, amount)) {
      s.status = 'active';
      s.couponLeft = Math.max(0, s.couponLeft - 1);
      s.periodEnd += PERIOD;
      return `${s.id} ${head}${what} ${String(amount)} paid${note}`;
    }
    s.status = 'past_due';
    s.failures = 0;
    s.due = amount;
    s.nextRetry = this.dunning.nextRetry(day);
    return `${s.id} ${head}${what} ${String(amount)} failed; retry day ${String(s.nextRetry)}`;
  }

  /** Every dated operation moves the clock forward; renewals due before it must have been processed. */
  private at(day: number, advancing = false): void {
    if (!Number.isInteger(day) || day < this.clock) throw new Error('Days must not go backwards');
    if (!advancing && this.nextEvent(day - 1) !== null) throw new Error(`Advance first: billing events are due before day ${String(day)}`);
    this.clock = day;
  }
  private plan(id: string): Plan {
    const p = this.plans.get(id);
    if (p === undefined) throw new Error(`Unknown plan ${id}`);
    return p;
  }
  private sub(id: string): Subscription {
    const s = this.subs.find((x) => x.id === id);
    if (s === undefined) throw new Error(`Unknown subscription ${id}`);
    return s;
  }
}

function simulate(ops: ReadonlyArray<BillingOp>): string[] {
  const svc = new BillingService(new CardsOnFile(), new DailyProration(), new FixedRetries(3, 2));
  return ops.map((o) => {
    switch (o.op) {
      case 'plan':
        return svc.addPlan(new Plan(o.id, o.price));
      case 'coupon':
        return svc.addCoupon(new Coupon(o.code, o.percent, o.cycles));
      case 'card':
        svc.cards.set(o.customer, o.works);
        return `${o.customer} card ${o.works ? 'works' : 'declines'}`;
      case 'subscribe':
        return svc.subscribe(o.sub, o.customer, o.plan, o.day, o.trialDays, o.coupon);
      case 'upgrade':
        return svc.upgrade(o.sub, o.plan, o.day);
      case 'downgrade':
        return svc.downgrade(o.sub, o.plan, o.day);
      case 'cancel':
        return svc.cancel(o.sub, o.day);
      case 'reactivate':
        return svc.reactivate(o.sub, o.day);
      case 'advance':
        return svc.advance(o.day);
    }
  });
}

const source = { number: 31, title: 'Subscription and Billing System', level: 'Advanced', origin: 'owner-brief' } as const;
const plan = (id: string, price: number): BillingOp => ({ op: 'plan', id, price });
const sub = (id: string, customer: string, p: string, day: number, trialDays: number, coupon?: string): BillingOp =>
  coupon === undefined ? { op: 'subscribe', sub: id, customer, plan: p, day, trialDays } : { op: 'subscribe', sub: id, customer, plan: p, day, trialDays, coupon };
const advance = (day: number): BillingOp => ({ op: 'advance', day });

export const l31: LldProblem<ReadonlyArray<BillingOp>, string[]> = {
  id: 'lld-31',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD subscription billing system', url: 'https://www.techinterview.org/post/3233464521/lld-subscription-billing-system/' },
    { label: 'techinterview.org — LLD billing system', url: 'https://www.techinterview.org/post/3233471265/lld-billing-system/' },
  ]),
  statement:
    'Design subscription billing for a SaaS product: plans are priced per 30-day period; customers subscribe with an optional free trial and a coupon (percent off for N cycles). Upgrades take effect at once with a prorated charge; downgrades wait for the next renewal; cancellation takes effect at period end. A failed renewal enters dunning — retries every 3 days, suspension after two failed retries — and a suspended subscription can be reactivated by paying what is due.',
  functional: [
    'Create plans and coupons.',
    'Subscribe with or without a trial; the first period is charged immediately when there is no trial.',
    'Upgrade now with daily proration; downgrade at renewal; cancel at period end.',
    'Advance time: renewals, trial ends, retries, suspensions and cancellations, in date order.',
    'Reactivate a suspended subscription.',
  ],
  nonFunctional: ['Deterministic: days are passed in and never go backwards.', 'Proration and dunning rules are replaceable.', 'Money in whole units; rounding happens once per charge.'],
  clarifying: [
    { question: 'Does a coupon apply to prorated charges?', assumption: 'No; only to full-period invoices.' },
    { question: 'Does a late retry shift the billing cycle?', assumption: 'No; the next renewal stays one period after the missed one.' },
    { question: 'Downgrade refunds?', assumption: 'None; the cheaper plan starts at the next renewal.' },
    { question: 'Can a past-due subscription change plan?', assumption: 'No; only active ones.' },
  ],
  entities: [
    { name: 'BillingService', responsibility: 'Facade and clock: subscriptions, plan changes, renewals, dunning.' },
    { name: 'Plan', responsibility: 'Price per period.' },
    { name: 'Coupon', responsibility: 'Percent off for a number of cycles.' },
    { name: 'Subscription', responsibility: 'Status, plan, pending change, period end, coupon cycles left, dunning state.' },
    { name: 'PaymentGateway', responsibility: 'Charges a customer.' },
    { name: 'CardsOnFile', responsibility: 'Simulated cards that work or decline.' },
    { name: 'ProrationPolicy', responsibility: 'Prices a mid-cycle change.' },
    { name: 'DailyProration', responsibility: 'Charge and credit by days left out of 30.' },
    { name: 'DunningPolicy', responsibility: 'Retry spacing and when to give up.' },
    { name: 'FixedRetries', responsibility: 'Retry every N days, at most M times.' },
  ],
  relationships: [
    { from: 'BillingService', to: 'Subscription', kind: 'composition', multiplicity: '1 → 0..*', why: 'All subscriptions.' },
    { from: 'BillingService', to: 'Plan', kind: 'composition', multiplicity: '1 → 0..*', why: 'The catalogue.' },
    { from: 'Subscription', to: 'Plan', kind: 'association', multiplicity: '0..* → 1 (+0..1 pending)', why: 'Current and scheduled plan.' },
    { from: 'Subscription', to: 'Coupon', kind: 'association', multiplicity: '0..* → 0..1', why: 'Discount for some cycles.' },
    { from: 'BillingService', to: 'PaymentGateway', kind: 'association', multiplicity: '1 → 1', why: 'Takes the money.' },
    { from: 'BillingService', to: 'ProrationPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Upgrade pricing.' },
    { from: 'BillingService', to: 'DunningPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Failed-payment handling.' },
    { from: 'CardsOnFile', to: 'PaymentGateway', kind: 'realization', multiplicity: '', why: 'One payment source.' },
    { from: 'DailyProration', to: 'ProrationPolicy', kind: 'realization', multiplicity: '', why: 'One proration rule.' },
    { from: 'FixedRetries', to: 'DunningPolicy', kind: 'realization', multiplicity: '', why: 'One retry schedule.' },
  ],
  model: {
    types: [
      t('svc', 'BillingService', 'class', ['subscribe:billing', 'upgrade:billing', 'downgrade:billing', 'cancel:billing', 'reactivate:billing', 'advance:billing', '-process:billing'], [['subs', 'sub'], ['plans', 'plan'], ['cards', 'gw'], ['proration', 'pro'], ['dunning', 'dun']]),
      t('plan', 'Plan', 'class', ['costsMoreThan:catalogue']),
      t('coupon', 'Coupon', 'class', ['apply:discount']),
      t('sub', 'Subscription', 'class', ['price:pricing', 'couponNote:pricing'], [['plan', 'plan'], ['coupon', 'coupon']]),
      t('gw', 'PaymentGateway', 'interface', ['charge:payment']),
      t('cards', 'CardsOnFile', 'class', ['charge:payment', 'set:payment'], [], ['gw']),
      t('pro', 'ProrationPolicy', 'interface', ['prorate:pricing']),
      t('daily', 'DailyProration', 'class', ['prorate:pricing'], [], ['pro']),
      t('dun', 'DunningPolicy', 'interface', ['nextRetry:dunning', 'exhausted:dunning']),
      t('fixed', 'FixedRetries', 'class', ['nextRetry:dunning', 'exhausted:dunning'], [], ['dun']),
    ],
  },
  patterns: [
    { name: 'State machine', where: 'Subscription.status', why: 'trialing → active ⇄ past_due → suspended, and cancelled; each operation is legal only in some states.' },
    { name: 'Strategy', where: 'ProrationPolicy and DunningPolicy', why: 'Finance changes proration (daily, none, credit only) and retry schedules without touching billing flow.' },
    { name: 'Event loop over due dates', where: 'BillingService.advance', why: 'Processing the earliest due event first keeps renewals and retries in correct order across subscriptions.' },
  ],
  simulate,
  code: [
    { src: '/** The next renewal day. While past due it stays on the missed renewal so the cycle does not drift. */', what: 'Anchored billing cycle.', why: 'Paying late must not move future renewal dates.', how: 'A successful retry adds one period to the missed date.' },
    { src: "return { charge: Math.round((newPrice * daysLeft) / PERIOD), credit: Math.round((oldPrice * daysLeft) / PERIOD) };", what: 'Daily proration.', why: 'The customer pays the difference only for the days left.', how: 'Two separately rounded numbers, so invoices show both.' },
    { src: '// Downgrades wait for the renewal: the customer already paid for this period.', what: 'Deferred downgrade.', why: 'Avoids refunds and abuse (downgrade, then upgrade with credit).', how: 'pendingPlan applied in process().' },
    { src: 'for (let e = this.nextEvent(day); e !== null; e = this.nextEvent(day)) out.push(`day ${String(e.day)}: ${this.process(e.sub, e.day)}`);', what: 'Earliest event first, repeatedly.', why: 'A retry created by a renewal may itself be due before the target day.', how: 'Loop until nothing is due.' },
    { src: 'if (this.dunning.exhausted(s.failures)) {', what: 'Suspension after the last retry.', why: 'Service stops for non-payment, but data is kept.', how: 'Reactivation pays what is due.' },
    { src: '/** Every dated operation moves the clock forward; renewals due before it must have been processed. */', what: 'No skipping billing events.', why: 'An upgrade priced against a stale period would be wrong.', how: 'Throws if something earlier is still due.' },
  ],
  sample: [plan('basic', 300), sub('S1', 'ana', 'basic', 0, 0), advance(30)],
  cases: [
    {
      name: 'prorated upgrade, renewal, deferred downgrade',
      kind: 'example',
      input: [plan('basic', 300), plan('pro', 600), sub('S1', 'ana', 'basic', 0, 0), { op: 'upgrade', sub: 'S1', plan: 'pro', day: 10 }, advance(30), { op: 'downgrade', sub: 'S1', plan: 'basic', day: 40 }, advance(60)],
      expected: [
        'plan basic: 300 per 30 days',
        'plan pro: 600 per 30 days',
        'S1: ana on basic, invoice 300 paid, renews day 30',
        'S1: basic → pro on day 10, prorated charge 200 (400 − 200 credit)',
        'day 30: S1 renewal 600 paid',
        'S1: moves to basic on day 60',
        'day 60: S1 now basic; renewal 300 paid',
      ],
      why: '20 days left: pro costs 400 for them and basic credits 200. The downgrade waits for day 60.',
    },
    {
      name: 'trial, coupon cycles, cancel at period end',
      kind: 'edge',
      input: [plan('basic', 300), { op: 'coupon', code: 'HALF', percent: 50, cycles: 2 }, sub('S1', 'bo', 'basic', 0, 14, 'HALF'), advance(14), advance(44), { op: 'cancel', sub: 'S1', day: 50 }, advance(80)],
      expected: [
        'plan basic: 300 per 30 days',
        'coupon HALF: 50% off for 2 cycles',
        'S1: bo on basic, trial until day 14',
        'day 14: S1 trial ended; invoice 150 paid (HALF 50%)',
        'day 44: S1 renewal 150 paid (HALF 50%)',
        'S1 cancels at day 74',
        'day 74: S1 cancelled',
      ],
      why: 'The trial is free; the coupon covers exactly two invoices; cancelling on day 50 keeps service until 74.',
    },
    {
      name: 'declined first payment, dunning, suspension, reactivation',
      kind: 'failure',
      input: [plan('basic', 300), plan('pro', 600), sub('S1', 'cy', 'basic', 0, 0), { op: 'card', customer: 'cy', works: false }, sub('S2', 'cy', 'pro', 1, 0), advance(33), advance(40), { op: 'upgrade', sub: 'S1', plan: 'pro', day: 41 }, { op: 'card', customer: 'cy', works: true }, { op: 'reactivate', sub: 'S1', day: 42 }],
      expected: [
        'plan basic: 300 per 30 days',
        'plan pro: 600 per 30 days',
        'S1: cy on basic, invoice 300 paid, renews day 30',
        'cy card declines',
        'refused: first payment of 600 declined',
        'day 30: S1 renewal 300 failed; retry day 33 | day 33: S1 retry 1 failed; retry day 36',
        'day 36: S1 retry 2 failed; suspended',
        'refused: S1 is suspended',
        'cy card works',
        'S1 reactivated on day 42: paid 300, renews day 72',
      ],
      why: 'Advancing to 33 processes the renewal and the retry it created. After two failed retries the subscription is suspended until paid.',
    },
  ],
  invalid: [
    { name: 'skipping a renewal', input: [plan('basic', 300), plan('pro', 600), sub('S1', 'a', 'basic', 0, 0), { op: 'upgrade', sub: 'S1', plan: 'pro', day: 45 }], error: 'Advance first', why: 'Day 30’s renewal was never processed.' },
    { name: 'unknown plan', input: [sub('S1', 'a', 'gold', 0, 0)], error: 'Unknown plan', why: 'Not in the catalogue.' },
    { name: 'days going backwards', input: [plan('basic', 300), advance(10), sub('S1', 'a', 'basic', 5, 0)], error: 'Days must not go backwards', why: 'One clock.' },
  ],
  edgeCases: ['Upgrade on the renewal day (0 days left: net 0).', 'Cancel during a trial (no charge at all).', 'Coupon with more cycles than the subscription lives.', 'Card fixed between retries (next retry succeeds).'],
  extensions: ['Annual plans and mixed intervals.', 'Usage-based add-ons billed in arrears.', 'Invoices with tax lines and credit notes.', 'Grace period before suspension with feature limits.'],
  alternatives: [
    { name: 'Immediate downgrade with credit', tradeoff: 'Friendlier; adds credit balances and refund logic.' },
    { name: 'Cron job per subscription', tradeoff: 'Simple to start; hard to test and to keep ordered across retries.' },
  ],
  tradeoffs: [
    { decision: 'Proration', chose: 'Daily, rounded per component', gaveUp: 'Exact seconds-level fairness.' },
    { decision: 'Cycle anchor', chose: 'Fixed after late payment', gaveUp: 'Giving late payers a full fresh period (except on reactivation).' },
  ],
  hints: [
    'Draw the subscription’s states and the events that move between them.',
    'A customer upgrades with 12 of 30 days left. Write the two numbers on the invoice.',
    'A Subscription with status, periodEnd, pendingPlan and dunning fields; an advance loop that always processes the earliest due event; strategies for proration and retries.',
  ],
  rubric: [
    { dimension: 'Lifecycle', weak: 'Active/cancelled only.', solid: 'Trial and cancel.', strong: 'Trial, past-due, suspended, reactivation, cancel at end.' },
    { dimension: 'Money', weak: 'Full price always.', solid: 'Coupons.', strong: 'Proration, coupon cycles, honest rounding.' },
    { dimension: 'Time', weak: 'Real clock.', solid: 'Injected day.', strong: 'Ordered event processing; no skipped renewals.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Plan/Subscription split.', strong: 'Plus proration and dunning strategies.' },
  ],
  requirementChanges: [
    { change: 'Three retries, 1, 3 and 7 days apart.', impact: 'Dunning schedule.', response: 'DunningPolicy returns the delay per retry number; process() asks it.' },
    { change: 'Upgrades during a trial.', impact: 'New legal transition.', response: 'Allow in trialing: switch plan, no charge, first invoice uses the new plan.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Basic 300 → pro 900 with 10 of 30 days left. Net prorated charge?', options: ['200', '300', '600'], answer: 0, why: '900×10/30 − 300×10/30 = 300 − 100 = 200.' },
    { competency: 'diagnostic', prompt: 'Customers who paid on a retry got their next renewal 3–6 days later each month. What was wrong?', answer: 'The next renewal was computed from the retry date instead of the missed renewal date, so the cycle drifted.', why: 'Anchor the cycle.' },
  ],
};
