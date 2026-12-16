// Planted bug: a trial upgrade is stored as a pending plan change instead of switching now, so the trial-end invoice reads as a later plan move.
// Subscription and Billing System (lld-31), v2: requirement change "Upgrades during a trial."
// A new legal transition: in trialing, upgrade switches the plan with no charge; the first invoice uses the new plan.

const PERIOD = 30;

class Plan {
  constructor(id, price) {
    this.id = id;
    this.price = price;
  }
  costsMoreThan(other) {
    return this.price > other.price;
  }
}

class Coupon {
  constructor(code, percent, cycles) {
    this.code = code;
    this.percent = percent;
    this.cycles = cycles;
  }
  apply(amount) {
    return Math.round(amount * (100 - this.percent) / 100);
  }
}

class Subscription {
  constructor(id, customer, plan, start, trialDays, coupon) {
    this.pendingPlan = null;
    this.cancelAtEnd = false;
    this.failures = 0;
    this.nextRetry = 0;
    this.due = 0;
    this.id = id;
    this.customer = customer;
    this.plan = plan;
    this.coupon = coupon;
    this.status = trialDays > 0 ? 'trialing' : 'active';
    // The next renewal day. While past due it stays on the missed renewal so the cycle does not drift.
    this.periodEnd = start + (trialDays > 0 ? trialDays : PERIOD);
    this.couponLeft = coupon?.cycles ?? 0;
  }
  /** What the next period costs, with the coupon if it still has cycles left. */
  price() {
    return this.coupon !== null && this.couponLeft > 0 ? this.coupon.apply(this.plan.price) : this.plan.price;
  }
  /** Plans can change while active and, since v2, during a trial. */
  canUpgrade() {
    return this.status === 'active' || this.status === 'trialing';
  }
  couponNote() {
    return this.coupon !== null && this.couponLeft > 0 ? ` (${this.coupon.code} ${this.coupon.percent}%)` : '';
  }
}

class CardsOnFile {
  constructor() {
    this.working = new Map();
  }
  set(customer, works) {
    this.working.set(customer, works);
  }
  /** A simulated card either works or declines, whatever the amount. */
  charge(customer, _amount) {
    return this.working.get(customer) ?? true;
  }
}

class DailyProration {
  prorate(oldPrice, newPrice, daysLeft) {
    return { charge: Math.round(newPrice * daysLeft / PERIOD), credit: Math.round(oldPrice * daysLeft / PERIOD) };
  }
}

class FixedRetries {
  constructor(every, max) {
    this.every = every;
    this.max = max;
  }
  nextRetry(day) {
    return day + this.every;
  }
  exhausted(failures) {
    return failures >= this.max;
  }
}

class BillingService {
  constructor(cards, proration, dunning) {
    this.plans = new Map();
    this.coupons = new Map();
    this.subs = [];
    this.clock = 0;
    this.cards = cards;
    this.proration = proration;
    this.dunning = dunning;
  }
  addPlan(p) {
    if (!Number.isInteger(p.price) || p.price < 1) throw new Error('Price must be a positive whole number');
    this.plans.set(p.id, p);
    return `plan ${p.id}: ${p.price} per ${PERIOD} days`;
  }
  addCoupon(c) {
    if (!Number.isInteger(c.percent) || c.percent < 1 || c.percent > 100) throw new Error('Percent must be 1 to 100');
    this.coupons.set(c.code, c);
    return `coupon ${c.code}: ${c.percent}% off for ${c.cycles} cycles`;
  }
  subscribe(id, customer, planId, day, trialDays, code) {
    this.at(day);
    if (this.subs.some((s) => s.id === id)) throw new Error(`Duplicate subscription ${id}`);
    const coupon = code === undefined ? null : this.coupons.get(code);
    if (coupon === undefined) throw new Error(`Unknown coupon ${code}`);
    const s = new Subscription(id, customer, this.plan(planId), day, trialDays, coupon);
    if (s.status === 'trialing') {
      this.subs.push(s);
      return `${id}: ${customer} on ${planId}, trial until day ${s.periodEnd}`;
    }
    const amount = s.price();
    const note = s.couponNote();
    if (!this.cards.charge(customer, amount)) return `refused: first payment of ${amount} declined`;
    s.couponLeft = Math.max(0, s.couponLeft - 1);
    this.subs.push(s);
    return `${id}: ${customer} on ${planId}, invoice ${amount} paid${note}, renews day ${s.periodEnd}`;
  }
  upgrade(id, planId, day) {
    this.at(day);
    const s = this.sub(id);
    const next = this.plan(planId);
    if (!s.canUpgrade()) return `refused: ${id} is ${s.status}`;
    if (!next.costsMoreThan(s.plan)) return `refused: ${planId} is not an upgrade from ${s.plan.id}; use downgrade`;
    if (s.status === 'trialing') {
      // Nothing has been paid yet, so there is nothing to prorate.
      const was = s.plan.id;
      s.pendingPlan = next;
      return `${id}: ${was} → ${planId} on day ${day}, no charge during trial`;
    }
    const { charge, credit } = this.proration.prorate(s.plan.price, next.price, s.periodEnd - day);
    const net = charge - credit;
    if (!this.cards.charge(s.customer, net)) return `refused: prorated charge of ${net} declined`;
    const from = s.plan.id;
    s.plan = next;
    return `${id}: ${from} → ${planId} on day ${day}, prorated charge ${net} (${charge} − ${credit} credit)`;
  }
  downgrade(id, planId, day) {
    this.at(day);
    const s = this.sub(id);
    const next = this.plan(planId);
    if (s.status !== 'active') return `refused: ${id} is ${s.status}`;
    if (!s.plan.costsMoreThan(next)) return `refused: ${planId} is not a downgrade from ${s.plan.id}`;
    // Downgrades wait for the renewal: the customer already paid for this period.
    s.pendingPlan = next;
    return `${id}: moves to ${planId} on day ${s.periodEnd}`;
  }
  cancel(id, day) {
    this.at(day);
    const s = this.sub(id);
    if (!s.canUpgrade()) return `refused: ${id} is ${s.status}`;
    s.cancelAtEnd = true;
    return `${id} cancels at day ${s.periodEnd}`;
  }
  reactivate(id, day) {
    this.at(day);
    const s = this.sub(id);
    if (s.status !== 'suspended') return `refused: ${id} is ${s.status}`;
    if (!this.cards.charge(s.customer, s.due)) return `refused: payment of ${s.due} declined`;
    s.status = 'active';
    s.periodEnd = day + PERIOD;
    return `${id} reactivated on day ${day}: paid ${s.due}, renews day ${s.periodEnd}`;
  }
  advance(day) {
    this.at(day, true);
    const out = [];
    for (let e = this.nextEvent(day); e !== null; e = this.nextEvent(day)) out.push(`day ${e.day}: ${this.process(e.sub, e.day)}`);
    return out.length === 0 ? 'nothing due' : out.join(' | ');
  }
  nextEvent(limit) {
    let best = null;
    for (const s of this.subs) {
      const d = s.status === 'past_due' ? s.nextRetry : s.status === 'active' || s.status === 'trialing' ? s.periodEnd : null;
      if (d !== null && d <= limit && (best === null || d < best.day)) best = { sub: s, day: d };
    }
    return best;
  }
  process(s, day) {
    if (s.status === 'past_due') {
      s.failures += 1;
      if (this.cards.charge(s.customer, s.due)) {
        s.status = 'active';
        s.periodEnd += PERIOD;
        return `${s.id} retry ${s.failures} paid; renews day ${s.periodEnd}`;
      }
      if (this.dunning.exhausted(s.failures)) {
        s.status = 'suspended';
        return `${s.id} retry ${s.failures} failed; suspended`;
      }
      s.nextRetry = this.dunning.nextRetry(day);
      return `${s.id} retry ${s.failures} failed; retry day ${s.nextRetry}`;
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
      return `${s.id} ${head}${what} ${amount} paid${note}`;
    }
    s.status = 'past_due';
    s.failures = 0;
    s.due = amount;
    s.nextRetry = this.dunning.nextRetry(day);
    return `${s.id} ${head}${what} ${amount} failed; retry day ${s.nextRetry}`;
  }
  /** Every dated operation moves the clock forward; renewals due before it must have been processed. */
  at(day, advancing = false) {
    if (!Number.isInteger(day) || day < this.clock) throw new Error('Days must not go backwards');
    if (!advancing && this.nextEvent(day - 1) !== null) throw new Error(`Advance first: billing events are due before day ${day}`);
    this.clock = day;
  }
  plan(id) {
    const p = this.plans.get(id);
    if (p === undefined) throw new Error(`Unknown plan ${id}`);
    return p;
  }
  sub(id) {
    const s = this.subs.find((x) => x.id === id);
    if (s === undefined) throw new Error(`Unknown subscription ${id}`);
    return s;
  }
}

function simulate(ops) {
  const svc = new BillingService(new CardsOnFile(), new DailyProration(), new FixedRetries(3, 2));
  return ops.map((o) => {
    switch (o.op) {
      case 'plan': return svc.addPlan(new Plan(o.id, o.price));
      case 'coupon': return svc.addCoupon(new Coupon(o.code, o.percent, o.cycles));
      case 'card':
        svc.cards.set(o.customer, o.works);
        return `${o.customer} card ${o.works ? 'works' : 'declines'}`;
      case 'subscribe': return svc.subscribe(o.sub, o.customer, o.plan, o.day, o.trialDays, o.coupon);
      case 'upgrade': return svc.upgrade(o.sub, o.plan, o.day);
      case 'downgrade': return svc.downgrade(o.sub, o.plan, o.day);
      case 'cancel': return svc.cancel(o.sub, o.day);
      case 'reactivate': return svc.reactivate(o.sub, o.day);
      case 'advance': return svc.advance(o.day);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
