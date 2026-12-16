// Planted bug: the demand check looks only at tickets issued before the hold, so a multi-ticket hold that crosses 80% pays the old price for all of it.
// Event Booking System (lld-34), v2: requirement change "Prices rise 10% after 80% sold."
// A DemandPricing strategy reads issued/capacity and wraps the early-bird pricing; the service is unchanged.

const HOLD_MINUTES = 10;

const PER_CUSTOMER = 4;

class Hold {
  constructor(id, customer, event, type, qty) {
    this.state = 'held';
    this.amount = 0;
    this.until = 0;
    this.id = id;
    this.customer = customer;
    this.event = event;
    this.type = type;
    this.qty = qty;
  }
  counts() {
    return this.state === 'held' || this.state === 'paid' || this.state === 'waitlisted';
  }
}

class TicketType {
  constructor(spec) {
    // Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat.
    this.issued = 0;
    this.waitlist = [];
    this.spec = spec;
  }
  available() {
    return this.spec.capacity - this.issued;
  }
}

class EarlyBirdPricing {
  price(type, qty) {
    let total = 0;
    for (let i = 0; i < qty; i += 1) total += type.issued + i < type.spec.early ? type.spec.earlyPrice : type.spec.price;
    return total;
  }
}

/** Once 80% of a type is issued, each further ticket costs 10% more (rounded) than the inner pricing says. */
class DemandPricing {
  constructor(inner) {
    this.inner = inner;
  }
  price(type, qty) {
    let total = 0;
    for (let i = 0; i < qty; i += 1) {
      const base = this.inner.price({ issued: type.issued + i, spec: type.spec }, 1);
      total += type.issued * 5 >= type.spec.capacity * 4 ? Math.round(base * 1.1) : base;
    }
    return total;
  }
}

class PercentFee {
  constructor(percent) {
    this.percent = percent;
  }
  refund(amount) {
    return Math.floor(amount * (100 - this.percent) / 100);
  }
}

class EventListing {
  constructor(id, specs) {
    this.cancelled = false;
    this.types = new Map();
    this.id = id;
    for (const s of specs) {
      for (const n of [s.capacity, s.early, s.earlyPrice, s.price]) if (!Number.isInteger(n) || n < 0) throw new Error('Capacities and prices must be whole numbers');
      if (s.early > s.capacity) throw new Error('Early-bird tickets cannot exceed capacity');
      this.types.set(s.name, new TicketType(s));
    }
  }
  type(name) {
    const ty = this.types.get(name);
    if (ty === undefined) throw new Error(`Unknown ticket type ${name} for ${this.id}`);
    return ty;
  }
}

class BookingService {
  constructor(pricing, refunds) {
    this.events = new Map();
    this.holds = [];
    this.clock = 0;
    this.pricing = pricing;
    this.refunds = refunds;
  }
  addEvent(e) {
    if (this.events.has(e.id)) throw new Error(`Duplicate event ${e.id}`);
    this.events.set(e.id, e);
    const parts = [...e.types.values()].map(({ spec: s }) => `${s.name} ${s.capacity} (${s.early > 0 ? `first ${s.early} at ${s.earlyPrice}, then ${s.price}` : String(s.price)})`);
    return `${e.id}: ${parts.join(', ')}`;
  }
  hold(id, customer, eventId, typeName, qty, at) {
    this.advance(at);
    if (this.holds.some((h) => h.id === id)) throw new Error(`Duplicate hold ${id}`);
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
    const e = this.event(eventId);
    const ty = e.type(typeName);
    if (e.cancelled) return `refused: ${eventId} is cancelled`;
    const has = this.holds.filter((h) => h.customer === customer && h.type === ty && h.counts()).reduce((s, h) => s + h.qty, 0);
    if (has + qty > PER_CUSTOMER) return `refused: ${customer} may have at most ${PER_CUSTOMER} ${typeName} tickets for ${eventId} (has ${has})`;
    const h = new Hold(id, customer, e, ty, qty);
    this.holds.push(h);
    // Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.
    if (ty.waitlist.length > 0 || ty.available() < qty) {
      h.state = 'waitlisted';
      ty.waitlist.push(h);
      return `${id}: ${customer} waitlisted for ${qty} ${typeName} (position ${ty.waitlist.length})`;
    }
    this.grant(h, at);
    return `${id}: ${customer} holds ${qty} ${typeName} for ${h.amount} until ${h.until}`;
  }
  pay(id, at) {
    this.advance(at);
    const h = this.find(id);
    if (h.state !== 'held') return `refused: ${id} is ${h.state}`;
    if (at >= h.until) return `refused: ${id} expired at ${h.until}`;
    h.state = 'paid';
    return `${id} paid ${h.amount}`;
  }
  refund(id, at) {
    this.advance(at);
    const h = this.find(id);
    if (h.state !== 'paid') return `refused: ${id} is not paid`;
    h.state = 'refunded';
    h.type.issued -= h.qty;
    const back = this.refunds.refund(h.amount);
    return [`${id} refunded ${back} (${h.amount - back === 0 ? 0 : Math.round((h.amount - back) * 100 / h.amount)}% fee)`, ...this.promote(h.type, at)].join(' | ');
  }
  tick(at) {
    this.advance(at);
    const out = [];
    for (const h of this.holds.filter((x) => x.state === 'held' && x.until <= at)) {
      h.state = 'expired';
      h.type.issued -= h.qty;
      out.push(`${h.id} expired: ${h.qty} ${h.type.spec.name} released`, ...this.promote(h.type, at));
    }
    return out.length === 0 ? 'nothing expired' : out.join(' | ');
  }
  cancelEvent(eventId, at) {
    this.advance(at);
    const e = this.event(eventId);
    if (e.cancelled) return `refused: ${eventId} is already cancelled`;
    e.cancelled = true;
    let count = 0;
    let total = 0;
    for (const h of this.holds.filter((x) => x.event === e)) {
      if (h.state === 'paid') {
        count += 1;
        total += h.amount;
        h.state = 'refunded';
      } else if (h.state === 'held' || h.state === 'waitlisted') h.state = 'cancelled';
    }
    // The organiser cancelled, so buyers get everything back: no fee.
    return `${eventId} cancelled: ${count} booking${count === 1 ? '' : 's'} refunded in full (${total})`;
  }
  /** Released tickets go to the head of the waitlist, in order, while the head's request fits. */
  promote(ty, at) {
    const out = [];
    for (let head = ty.waitlist[0]; head !== undefined && head.qty <= ty.available(); head = ty.waitlist[0]) {
      ty.waitlist.shift();
      this.grant(head, at);
      out.push(`${head.id}: ${head.customer} now holds ${head.qty} ${ty.spec.name} for ${head.amount} until ${head.until}`);
    }
    return out;
  }
  grant(h, at) {
    h.amount = this.pricing.price(h.type, h.qty);
    h.type.issued += h.qty;
    h.state = 'held';
    h.until = at + HOLD_MINUTES;
  }
  advance(at) {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  event(id) {
    const e = this.events.get(id);
    if (e === undefined) throw new Error(`Unknown event ${id}`);
    return e;
  }
  find(id) {
    const h = this.holds.find((x) => x.id === id);
    if (h === undefined) throw new Error(`Unknown hold ${id}`);
    return h;
  }
}

function simulate(ops) {
  const svc = new BookingService(new DemandPricing(new EarlyBirdPricing()), new PercentFee(10));
  return ops.map((o) => {
    switch (o.op) {
      case 'event': return svc.addEvent(new EventListing(o.id, o.types));
      case 'hold': return svc.hold(o.hold, o.customer, o.event, o.type, o.qty, o.at);
      case 'pay': return svc.pay(o.hold, o.at);
      case 'refund': return svc.refund(o.hold, o.at);
      case 'tick': return svc.tick(o.at);
      case 'cancelEvent': return svc.cancelEvent(o.event, o.at);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
