import { lldCredit, t, type LldProblem } from '../types.js';

export interface TypeSpec {
  readonly name: string;
  readonly capacity: number;
  readonly early: number;
  readonly earlyPrice: number;
  readonly price: number;
}

export type EventOp =
  | { readonly op: 'event'; readonly id: string; readonly types: ReadonlyArray<TypeSpec> }
  | { readonly op: 'hold'; readonly hold: string; readonly customer: string; readonly event: string; readonly type: string; readonly qty: number; readonly at: number }
  | { readonly op: 'pay'; readonly hold: string; readonly at: number }
  | { readonly op: 'refund'; readonly hold: string; readonly at: number }
  | { readonly op: 'tick'; readonly at: number }
  | { readonly op: 'cancelEvent'; readonly event: string; readonly at: number };

const HOLD_MINUTES = 10;
const PER_CUSTOMER = 4;

type HoldState = 'held' | 'paid' | 'waitlisted' | 'expired' | 'refunded' | 'cancelled';

class Hold {
  state: HoldState = 'held';
  amount = 0;
  until = 0;
  constructor(readonly id: string, readonly customer: string, readonly event: EventListing, readonly type: TicketType, readonly qty: number) {}
  counts(): boolean {
    return this.state === 'held' || this.state === 'paid' || this.state === 'waitlisted';
  }
}

class TicketType {
  /** Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat. */
  issued = 0;
  readonly waitlist: Hold[] = [];
  constructor(readonly spec: TypeSpec) {}
  available(): number {
    return this.spec.capacity - this.issued;
  }
}

/** Prices the next qty tickets of a type, given how many are already issued. */
interface PricingStrategy {
  price(type: TicketType, qty: number): number;
}

class EarlyBirdPricing implements PricingStrategy {
  price(type: TicketType, qty: number): number {
    let total = 0;
    for (let i = 0; i < qty; i += 1) total += type.issued + i < type.spec.early ? type.spec.earlyPrice : type.spec.price;
    return total;
  }
}

interface RefundPolicy {
  refund(amount: number): number;
}

class PercentFee implements RefundPolicy {
  constructor(readonly percent: number) {}
  refund(amount: number): number {
    return Math.floor((amount * (100 - this.percent)) / 100);
  }
}

class EventListing {
  cancelled = false;
  readonly types = new Map<string, TicketType>();
  constructor(readonly id: string, specs: ReadonlyArray<TypeSpec>) {
    for (const s of specs) {
      for (const n of [s.capacity, s.early, s.earlyPrice, s.price]) if (!Number.isInteger(n) || n < 0) throw new Error('Capacities and prices must be whole numbers');
      if (s.early > s.capacity) throw new Error('Early-bird tickets cannot exceed capacity');
      this.types.set(s.name, new TicketType(s));
    }
  }
  type(name: string): TicketType {
    const ty = this.types.get(name);
    if (ty === undefined) throw new Error(`Unknown ticket type ${name} for ${this.id}`);
    return ty;
  }
}

class BookingService {
  private readonly events = new Map<string, EventListing>();
  private readonly holds: Hold[] = [];
  private clock = 0;
  constructor(private readonly pricing: PricingStrategy, private readonly refunds: RefundPolicy) {}

  addEvent(e: EventListing): string {
    if (this.events.has(e.id)) throw new Error(`Duplicate event ${e.id}`);
    this.events.set(e.id, e);
    const parts = [...e.types.values()].map(({ spec: s }) => `${s.name} ${String(s.capacity)} (${s.early > 0 ? `first ${String(s.early)} at ${String(s.earlyPrice)}, then ${String(s.price)}` : String(s.price)})`);
    return `${e.id}: ${parts.join(', ')}`;
  }

  hold(id: string, customer: string, eventId: string, typeName: string, qty: number, at: number): string {
    this.advance(at);
    if (this.holds.some((h) => h.id === id)) throw new Error(`Duplicate hold ${id}`);
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
    const e = this.event(eventId);
    const ty = e.type(typeName);
    if (e.cancelled) return `refused: ${eventId} is cancelled`;
    const has = this.holds.filter((h) => h.customer === customer && h.type === ty && h.counts()).reduce((s, h) => s + h.qty, 0);
    if (has + qty > PER_CUSTOMER) return `refused: ${customer} may have at most ${String(PER_CUSTOMER)} ${typeName} tickets for ${eventId} (has ${String(has)})`;
    const h = new Hold(id, customer, e, ty, qty);
    this.holds.push(h);
    // Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.
    if (ty.waitlist.length > 0 || ty.available() < qty) {
      h.state = 'waitlisted';
      ty.waitlist.push(h);
      return `${id}: ${customer} waitlisted for ${String(qty)} ${typeName} (position ${String(ty.waitlist.length)})`;
    }
    this.grant(h, at);
    return `${id}: ${customer} holds ${String(qty)} ${typeName} for ${String(h.amount)} until ${String(h.until)}`;
  }

  pay(id: string, at: number): string {
    this.advance(at);
    const h = this.find(id);
    if (h.state !== 'held') return `refused: ${id} is ${h.state}`;
    if (at >= h.until) return `refused: ${id} expired at ${String(h.until)}`;
    h.state = 'paid';
    return `${id} paid ${String(h.amount)}`;
  }

  refund(id: string, at: number): string {
    this.advance(at);
    const h = this.find(id);
    if (h.state !== 'paid') return `refused: ${id} is not paid`;
    h.state = 'refunded';
    h.type.issued -= h.qty;
    const back = this.refunds.refund(h.amount);
    return [`${id} refunded ${String(back)} (${String(h.amount - back === 0 ? 0 : Math.round(((h.amount - back) * 100) / h.amount))}% fee)`, ...this.promote(h.type, at)].join(' | ');
  }

  tick(at: number): string {
    this.advance(at);
    const out: string[] = [];
    for (const h of this.holds.filter((x) => x.state === 'held' && x.until <= at)) {
      h.state = 'expired';
      h.type.issued -= h.qty;
      out.push(`${h.id} expired: ${String(h.qty)} ${h.type.spec.name} released`, ...this.promote(h.type, at));
    }
    return out.length === 0 ? 'nothing expired' : out.join(' | ');
  }

  cancelEvent(eventId: string, at: number): string {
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
    return `${eventId} cancelled: ${String(count)} booking${count === 1 ? '' : 's'} refunded in full (${String(total)})`;
  }

  /** Released tickets go to the head of the waitlist, in order, while the head's request fits. */
  private promote(ty: TicketType, at: number): string[] {
    const out: string[] = [];
    for (let head = ty.waitlist[0]; head !== undefined && head.qty <= ty.available(); head = ty.waitlist[0]) {
      ty.waitlist.shift();
      this.grant(head, at);
      out.push(`${head.id}: ${head.customer} now holds ${String(head.qty)} ${ty.spec.name} for ${String(head.amount)} until ${String(head.until)}`);
    }
    return out;
  }
  private grant(h: Hold, at: number): void {
    h.amount = this.pricing.price(h.type, h.qty);
    h.type.issued += h.qty;
    h.state = 'held';
    h.until = at + HOLD_MINUTES;
  }
  private advance(at: number): void {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  private event(id: string): EventListing {
    const e = this.events.get(id);
    if (e === undefined) throw new Error(`Unknown event ${id}`);
    return e;
  }
  private find(id: string): Hold {
    const h = this.holds.find((x) => x.id === id);
    if (h === undefined) throw new Error(`Unknown hold ${id}`);
    return h;
  }
}

function simulate(ops: ReadonlyArray<EventOp>): string[] {
  const svc = new BookingService(new EarlyBirdPricing(), new PercentFee(10));
  return ops.map((o) => {
    switch (o.op) {
      case 'event':
        return svc.addEvent(new EventListing(o.id, o.types));
      case 'hold':
        return svc.hold(o.hold, o.customer, o.event, o.type, o.qty, o.at);
      case 'pay':
        return svc.pay(o.hold, o.at);
      case 'refund':
        return svc.refund(o.hold, o.at);
      case 'tick':
        return svc.tick(o.at);
      case 'cancelEvent':
        return svc.cancelEvent(o.event, o.at);
    }
  });
}

const source = { number: 34, title: 'Event Booking System', level: 'Advanced', origin: 'owner-brief' } as const;
const ty = (name: string, capacity: number, price: number, early = 0, earlyPrice = 0): TypeSpec => ({ name, capacity, early, earlyPrice, price });
const hold = (h: string, customer: string, event: string, type: string, qty: number, at: number): EventOp => ({ op: 'hold', hold: h, customer, event, type, qty, at });
const pay = (h: string, at: number): EventOp => ({ op: 'pay', hold: h, at });

export const l34: LldProblem<ReadonlyArray<EventOp>, string[]> = {
  id: 'lld-34',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD event booking', url: 'https://www.techinterview.org/post/3233465705/lld-event-booking/' },
    { label: 'awesome-low-level-design — concert ticket booking system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/concert-ticket-booking-system.md' },
  ]),
  statement:
    'Design ticket sales for events such as concerts: each event has ticket types with a capacity and early-bird pricing for the first tickets sold. A buyer’s request becomes a 10-minute hold, then a paid booking. Each buyer may have at most 4 tickets of a type. When a type is sold out, requests join a strict first-come waitlist that is served automatically as tickets are released by expiry or refund. Refunds keep a 10% fee; if the organiser cancels, everyone is refunded in full.',
  functional: [
    'Create events with ticket types, capacities and early-bird prices.',
    'Hold tickets for 10 minutes; pay within the hold.',
    'Limit each customer to 4 tickets per type.',
    'Waitlist strictly in order; promote automatically when tickets free up.',
    'Refund paid bookings minus 10%; organiser cancellation refunds all in full.',
  ],
  nonFunctional: ['Never sell more than capacity (holds count against it).', 'Deterministic: time is passed in.', 'Pricing and refund rules are replaceable.'],
  clarifying: [
    { question: 'Is the early-bird price kept if a hold expires?', assumption: 'No; prices are computed when tickets are granted, from how many are issued then.' },
    { question: 'May someone jump the waitlist if their smaller request fits?', assumption: 'No; strict FIFO.' },
    { question: 'Do waitlisted tickets count towards the per-customer limit?', assumption: 'Yes, to stop queue flooding.' },
    { question: 'Who expires holds?', assumption: 'A tick at a given time; paying after expiry is refused.' },
  ],
  entities: [
    { name: 'BookingService', responsibility: 'Facade: events, holds, payments, expiry, refunds, cancellations, waitlists.' },
    { name: 'EventListing', responsibility: 'An event and its ticket types.' },
    { name: 'TicketType', responsibility: 'Capacity, issued count, waitlist.' },
    { name: 'Hold', responsibility: 'A request: customer, quantity, price, expiry, state.' },
    { name: 'PricingStrategy', responsibility: 'Prices granted tickets.' },
    { name: 'EarlyBirdPricing', responsibility: 'Cheaper first N tickets.' },
    { name: 'RefundPolicy', responsibility: 'How much a buyer gets back.' },
    { name: 'PercentFee', responsibility: 'Keeps a percentage.' },
  ],
  relationships: [
    { from: 'BookingService', to: 'EventListing', kind: 'composition', multiplicity: '1 → 0..*', why: 'All events.' },
    { from: 'BookingService', to: 'Hold', kind: 'composition', multiplicity: '1 → 0..*', why: 'Every request ever made.' },
    { from: 'EventListing', to: 'TicketType', kind: 'composition', multiplicity: '1 → 1..*', why: 'GA, VIP and so on.' },
    { from: 'TicketType', to: 'Hold', kind: 'aggregation', multiplicity: '1 → 0..* (waitlist)', why: 'Requests waiting in order.' },
    { from: 'Hold', to: 'TicketType', kind: 'association', multiplicity: '0..* → 1', why: 'What is held.' },
    { from: 'BookingService', to: 'PricingStrategy', kind: 'association', multiplicity: '1 → 1', why: 'Prices at grant time.' },
    { from: 'BookingService', to: 'RefundPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Buyer refunds.' },
    { from: 'EarlyBirdPricing', to: 'PricingStrategy', kind: 'realization', multiplicity: '', why: 'One pricing rule.' },
    { from: 'PercentFee', to: 'RefundPolicy', kind: 'realization', multiplicity: '', why: 'One refund rule.' },
  ],
  model: {
    types: [
      t('svc', 'BookingService', 'class', ['addEvent:booking', 'hold:booking', 'pay:booking', 'refund:booking', 'tick:booking', 'cancelEvent:booking', '-promote:booking'], [['events', 'ev'], ['holds', 'hold'], ['pricing', 'price'], ['refunds', 'ref']]),
      t('ev', 'EventListing', 'class', ['type:catalogue'], [['types', 'tt']]),
      t('tt', 'TicketType', 'class', ['available:capacity'], [['waitlist', null]]),
      t('hold', 'Hold', 'class', ['counts:limits'], [['type', 'tt'], ['event', 'ev']]),
      t('price', 'PricingStrategy', 'interface', ['price:pricing']),
      t('early', 'EarlyBirdPricing', 'class', ['price:pricing'], [], ['price']),
      t('ref', 'RefundPolicy', 'interface', ['refund:refunds']),
      t('pct', 'PercentFee', 'class', ['refund:refunds'], [], ['ref']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'PricingStrategy and RefundPolicy', why: 'Dynamic pricing and refund terms vary per event; the booking flow does not.' },
    { name: 'FIFO queue with automatic promotion', where: 'TicketType.waitlist / promote()', why: 'Every release path (expiry, refund) serves waiting buyers fairly without manual work.' },
    { name: 'State machine', where: 'Hold.state', why: 'held → paid → refunded, held → expired, waitlisted → held, and cancelled.' },
  ],
  simulate,
  code: [
    { src: '/** Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat. */', what: 'Capacity counts holds.', why: 'Overselling happens when only payments count.', how: 'Released on expiry or refund.' },
    { src: 'for (let i = 0; i < qty; i += 1) total += type.issued + i < type.spec.early ? type.spec.earlyPrice : type.spec.price;', what: 'Early-bird by ticket position.', why: 'A request can straddle the early-bird boundary.', how: 'Each ticket priced by its index.' },
    { src: '// Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.', what: 'No queue-jumping.', why: 'Fairness: small requests would otherwise starve larger ones ahead of them.', how: 'Check the queue before capacity.' },
    { src: 'if (at >= h.until) return `refused: ${id} expired at ${String(h.until)}`;', what: 'Late payment refused.', why: 'The tickets may already belong to someone else.', how: 'The sweep releases them on the next tick.' },
    { src: '/** Released tickets go to the head of the waitlist, in order, while the head\'s request fits. */', what: 'Waitlist promotion.', why: 'Serve waiting buyers immediately.', how: 'Stops at the first request that does not fit.' },
  ],
  sample: [{ op: 'event', id: 'E1', types: [ty('GA', 5, 150, 2, 100)] }, hold('H1', 'ana', 'E1', 'GA', 3, 0), pay('H1', 5)],
  cases: [
    {
      name: 'early-bird hold, waitlist, expiry, refund promotes',
      kind: 'example',
      input: [{ op: 'event', id: 'E1', types: [ty('GA', 5, 150, 2, 100), ty('VIP', 2, 400)] }, hold('H1', 'ana', 'E1', 'GA', 3, 0), hold('H2', 'bo', 'E1', 'GA', 3, 1), pay('H1', 5), hold('H3', 'cy', 'E1', 'VIP', 2, 6), { op: 'tick', at: 16 }, { op: 'refund', hold: 'H1', at: 20 }],
      expected: [
        'E1: GA 5 (first 2 at 100, then 150), VIP 2 (400)',
        'H1: ana holds 3 GA for 350 until 10',
        'H2: bo waitlisted for 3 GA (position 1)',
        'H1 paid 350',
        'H3: cy holds 2 VIP for 800 until 16',
        'H3 expired: 2 VIP released',
        'H1 refunded 315 (10% fee) | H2: bo now holds 3 GA for 350 until 30',
      ],
      why: 'Two early-bird tickets plus one regular = 350. The refund frees GA, so bo is served at once — again with the early-bird price, because GA is back to 0 issued.',
    },
    {
      name: 'per-customer limit and strict FIFO',
      kind: 'edge',
      input: [{ op: 'event', id: 'E2', types: [ty('GA', 4, 50)] }, hold('H1', 'ana', 'E2', 'GA', 3, 0), hold('H2', 'ana', 'E2', 'GA', 2, 1), hold('H2', 'bo', 'E2', 'GA', 2, 1), hold('H3', 'cy', 'E2', 'GA', 1, 2), { op: 'tick', at: 10 }, pay('H3', 15)],
      expected: [
        'E2: GA 4 (50)',
        'H1: ana holds 3 GA for 150 until 10',
        'refused: ana may have at most 4 GA tickets for E2 (has 3)',
        'H2: bo waitlisted for 2 GA (position 1)',
        'H3: cy waitlisted for 1 GA (position 2)',
        'H1 expired: 3 GA released | H2: bo now holds 2 GA for 100 until 20 | H3: cy now holds 1 GA for 50 until 20',
        'H3 paid 50',
      ],
      why: 'One GA ticket was free, but cy waits behind bo. A refused hold leaves no record, so H2 is reused.',
    },
    {
      name: 'late payment, expiry, organiser cancellation',
      kind: 'failure',
      input: [{ op: 'event', id: 'E3', types: [ty('GA', 2, 80), ty('VIP', 1, 200)] }, hold('H1', 'ana', 'E3', 'VIP', 1, 0), pay('H1', 12), { op: 'tick', at: 12 }, pay('H1', 13), hold('H2', 'bo', 'E3', 'GA', 2, 13), pay('H2', 14), { op: 'cancelEvent', event: 'E3', at: 16 }, hold('H3', 'cy', 'E3', 'GA', 1, 17)],
      expected: [
        'E3: GA 2 (80), VIP 1 (200)',
        'H1: ana holds 1 VIP for 200 until 10',
        'refused: H1 expired at 10',
        'H1 expired: 1 VIP released',
        'refused: H1 is expired',
        'H2: bo holds 2 GA for 160 until 23',
        'H2 paid 160',
        'E3 cancelled: 1 booking refunded in full (160)',
        'refused: E3 is cancelled',
      ],
      why: 'Paying after the hold ends is refused even before the sweep; organiser cancellation refunds with no fee.',
    },
  ],
  invalid: [
    { name: 'unknown ticket type', input: [{ op: 'event', id: 'E1', types: [ty('GA', 2, 10)] }, hold('H1', 'ana', 'E1', 'VIP', 1, 0)], error: 'Unknown ticket type', why: 'Not on sale.' },
    { name: 'time goes backwards', input: [{ op: 'event', id: 'E1', types: [ty('GA', 2, 10)] }, { op: 'tick', at: 5 }, hold('H1', 'ana', 'E1', 'GA', 1, 3)], error: 'Time must not go backwards', why: 'One clock.' },
    { name: 'more early-bird than capacity', input: [{ op: 'event', id: 'E1', types: [ty('GA', 2, 10, 3, 5)] }], error: 'cannot exceed capacity', why: 'Impossible price plan.' },
  ],
  edgeCases: ['A request that straddles the early-bird boundary.', 'A waitlist head too large to fit while smaller requests behind it would fit.', 'Paying exactly at the expiry minute (refused).', 'Cancelling an event with only waitlisted requests.'],
  extensions: ['Reserved seating (seat maps) alongside general admission.', 'Bot protection: queue tokens before holds.', 'Resale marketplace with price caps.', 'Waitlist offers that the buyer must accept within N minutes.'],
  alternatives: [
    { name: 'Pay first, no holds', tradeoff: 'No expiry logic; buyers lose races at the payment step and oversell risks rise.' },
    { name: 'Best-fit waitlist (serve whoever fits)', tradeoff: 'Better utilisation; unfair to larger groups.' },
  ],
  tradeoffs: [
    { decision: 'Price timing', chose: 'At grant', gaveUp: 'Guaranteeing the price seen when joining the waitlist.' },
    { decision: 'Expiry', chose: 'Swept by tick; late payment refused immediately', gaveUp: 'Instant release at the exact expiry moment.' },
  ],
  hints: [
    'Two buyers both see the last ticket. When does one of them own it?',
    'Tickets come back by expiry and by refund. Where should the waitlist logic live so both paths use it?',
    'Holds that count against capacity, a pricing strategy using the issued count, a FIFO waitlist per type, and one promote() called by every release path.',
  ],
  rubric: [
    { dimension: 'Correctness', weak: 'Oversells.', solid: 'Counts paid.', strong: 'Counts holds; expiry and refunds release.' },
    { dimension: 'Fairness', weak: 'No limits.', solid: 'Per-customer cap.', strong: 'Cap plus strict FIFO with auto-promotion.' },
    { dimension: 'Pricing', weak: 'Flat.', solid: 'Early bird.', strong: 'Per-ticket early bird via strategy.' },
    { dimension: 'Money', weak: 'No refunds.', solid: 'Refunds.', strong: 'Fee policy plus full refunds on organiser cancellation.' },
  ],
  requirementChanges: [
    { change: 'Prices rise 10% after 80% sold.', impact: 'New pricing.', response: 'A DemandPricing strategy reading issued/capacity.' },
    { change: 'Waitlisted buyers must accept offers.', impact: 'Promotion creates an offer, not a hold.', response: 'An offered state with its own expiry; on decline, promote the next.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Capacity 6, first 3 at 100 then 200. 2 issued. Price for 3 tickets?', options: ['500', '400', '300'], answer: 0, why: 'One early (100) + two regular (400).' },
    { competency: 'conceptual', prompt: 'Why must held (unpaid) tickets count against capacity?', answer: 'Otherwise two buyers could hold the same last ticket and both try to pay; one would be charged for nothing or the event oversold.', why: 'Holds are temporary ownership.' },
  ],
};
