import { lldCredit, t, type LldProblem } from '../types.js';

export type MovieOp =
  | { readonly op: 'show'; readonly id: string; readonly rows: number; readonly cols: number; readonly premiumRows: number }
  | { readonly op: 'hold'; readonly user: string; readonly show: string; readonly seats: ReadonlyArray<string>; readonly at: number }
  | { readonly op: 'confirm'; readonly user: string; readonly hold: string; readonly at: number }
  | { readonly op: 'cancel'; readonly booking: string }
  | { readonly op: 'available'; readonly show: string; readonly at: number };

const HOLD_MINUTES = 10;
type Tier = 'regular' | 'premium';

class SeatHold {
  confirmed = false;
  constructor(readonly id: string, readonly user: string, readonly showId: string, readonly seatIds: ReadonlyArray<string>, readonly expiresAt: number) {}
  live(at: number): boolean {
    return !this.confirmed && at < this.expiresAt;
  }
}

class Seat {
  bookedBy: string | null = null;
  hold: SeatHold | null = null;
  constructor(readonly id: string, readonly tier: Tier) {}
  /** Free means: not booked, and no hold that is still live at this moment. */
  isFree(at: number): boolean {
    return this.bookedBy === null && (this.hold === null || !this.hold.live(at));
  }
}

class Show {
  readonly seats = new Map<string, Seat>();
  constructor(readonly id: string, rows: number, cols: number, premiumRows: number) {
    for (let r = 0; r < rows; r++)
      for (let c = 1; c <= cols; c++) {
        const id = `${String.fromCharCode(65 + r)}${String(c)}`;
        this.seats.set(id, new Seat(id, r >= rows - premiumRows ? 'premium' : 'regular'));
      }
  }
  seat(id: string): Seat {
    const s = this.seats.get(id);
    if (s === undefined) throw new Error(`Unknown seat ${id} in show ${this.id}`);
    return s;
  }
}

interface PricingPolicy {
  price(seat: Seat): number;
}

class TierPricing implements PricingPolicy {
  price(seat: Seat): number {
    return seat.tier === 'premium' ? 250 : 150;
  }
}

class Booking {
  cancelled = false;
  constructor(readonly id: string, readonly user: string, readonly showId: string, readonly seatIds: ReadonlyArray<string>, readonly amount: number) {}
}

class BookingService {
  private readonly shows = new Map<string, Show>();
  private readonly holds = new Map<string, SeatHold>();
  private readonly bookings = new Map<string, Booking>();
  private holdSeq = 1;
  private bookingSeq = 1;
  constructor(private readonly pricing: PricingPolicy) {}

  addShow(s: Show): void {
    this.shows.set(s.id, s);
  }
  hold(user: string, showId: string, seatIds: ReadonlyArray<string>, at: number): string {
    if (seatIds.length === 0) throw new Error('Choose at least one seat');
    const show = this.show(showId);
    const seats = seatIds.map((id) => show.seat(id));
    // All seats or none: check every seat before holding any.
    const taken = seats.find((s) => !s.isFree(at));
    if (taken !== undefined) return `refused: ${taken.id} not available`;
    const hold = new SeatHold(`H${String(this.holdSeq++)}`, user, showId, seatIds, at + HOLD_MINUTES);
    for (const s of seats) s.hold = hold;
    this.holds.set(hold.id, hold);
    const total = seats.reduce((sum, s) => sum + this.pricing.price(s), 0);
    return `${hold.id} held ${seatIds.join(',')} for ${user} until ${String(hold.expiresAt)}, total ${String(total)}`;
  }
  confirm(user: string, holdId: string, at: number): string {
    const hold = this.holds.get(holdId);
    if (hold === undefined) throw new Error(`Unknown hold ${holdId}`);
    if (hold.user !== user) throw new Error(`Hold ${holdId} belongs to another user`);
    if (!hold.live(at)) return `refused: hold ${holdId} expired`;
    const show = this.show(hold.showId);
    const seats = hold.seatIds.map((id) => show.seat(id));
    hold.confirmed = true;
    for (const s of seats) s.bookedBy = user;
    const amount = seats.reduce((sum, s) => sum + this.pricing.price(s), 0);
    const booking = new Booking(`B${String(this.bookingSeq++)}`, user, show.id, hold.seatIds, amount);
    this.bookings.set(booking.id, booking);
    return `${booking.id} confirmed ${hold.seatIds.join(',')} for ${user}, paid ${String(amount)}`;
  }
  cancel(bookingId: string): string {
    const b = this.bookings.get(bookingId);
    if (b === undefined) throw new Error(`Unknown booking ${bookingId}`);
    if (b.cancelled) return `refused: ${bookingId} already cancelled`;
    const show = this.show(b.showId);
    for (const id of b.seatIds) {
      const s = show.seat(id);
      s.bookedBy = null;
      s.hold = null;
    }
    b.cancelled = true;
    return `${bookingId} cancelled, refund ${String(b.amount)}`;
  }
  available(showId: string, at: number): string {
    const show = this.show(showId);
    const free = [...show.seats.values()].filter((s) => s.isFree(at)).length;
    return `free ${String(free)} of ${String(show.seats.size)}`;
  }
  private show(id: string): Show {
    const s = this.shows.get(id);
    if (s === undefined) throw new Error(`Unknown show ${id}`);
    return s;
  }
}

function simulate(ops: ReadonlyArray<MovieOp>): string[] {
  const svc = new BookingService(new TierPricing());
  return ops.map((o) => {
    switch (o.op) {
      case 'show':
        svc.addShow(new Show(o.id, o.rows, o.cols, o.premiumRows));
        return `show ${o.id}`;
      case 'hold':
        return svc.hold(o.user, o.show, o.seats, o.at);
      case 'confirm':
        return svc.confirm(o.user, o.hold, o.at);
      case 'cancel':
        return svc.cancel(o.booking);
      case 'available':
        return svc.available(o.show, o.at);
    }
  });
}

const source = { number: 12, title: 'Movie Ticket Booking', level: 'Intermediate', origin: 'owner-brief' } as const;
const s1: MovieOp = { op: 'show', id: 'S1', rows: 3, cols: 3, premiumRows: 1 };

export const l12: LldProblem<ReadonlyArray<MovieOp>, string[]> = {
  id: 'lld-12',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Movie Ticket Booking System', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/movie-ticket-booking-system.md' },
    { label: 'Grokking OOD (tssovi) — Design a movie ticket booking system', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-a-movie-ticket-booking-system.md' },
  ]),
  statement:
    'Design seat booking for cinema shows: a customer picks seats on a show’s seat map, the seats are held for 10 minutes while they pay, and confirming turns the hold into a booking. Two customers must never get the same seat; expired holds free their seats; bookings can be cancelled with a refund. Back rows are premium and cost more.',
  functional: ['Create shows with a seat map and premium back rows.', 'Hold a set of seats all-or-nothing for 10 minutes.', 'Confirm a live hold into a booking; refuse expired holds.', 'Cancel a booking and free its seats; report free seats.'],
  nonFunctional: ['No seat is ever sold twice.', 'Holds expire without a background job (checked on access).', 'Pricing rules replaceable.'],
  clarifying: [
    { question: 'Hold length?', assumption: '10 minutes.' },
    { question: 'Partial holds when one seat is taken?', assumption: 'No; the whole request is refused.' },
    { question: 'Prices?', assumption: 'Regular 150, premium 250; refund in full on cancel.' },
  ],
  entities: [
    { name: 'BookingService', responsibility: 'Holds, confirms and cancels; enforces all-or-nothing.' },
    { name: 'Show', responsibility: 'One screening and its seat map.' },
    { name: 'Seat', responsibility: 'Tier, booking and current hold; decides if it is free at a time.' },
    { name: 'SeatHold', responsibility: 'A user’s temporary claim on seats until a time.' },
    { name: 'Booking', responsibility: 'A paid set of seats and its amount.' },
    { name: 'PricingPolicy', responsibility: 'Price of a seat.' },
    { name: 'TierPricing', responsibility: 'Regular and premium prices.' },
  ],
  relationships: [
    { from: 'BookingService', to: 'Show', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Shows are registered with the service.' },
    { from: 'Show', to: 'Seat', kind: 'composition', multiplicity: '1 → 1..*', why: 'Seats are part of a show’s map.' },
    { from: 'Seat', to: 'SeatHold', kind: 'association', multiplicity: '0..* → 0..1', why: 'A seat may be under one hold; a hold covers several seats.' },
    { from: 'BookingService', to: 'Booking', kind: 'composition', multiplicity: '1 → 0..*', why: 'Bookings are created by the service.' },
    { from: 'BookingService', to: 'PricingPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Prices come from the policy.' },
    { from: 'TierPricing', to: 'PricingPolicy', kind: 'realization', multiplicity: '', why: 'One pricing rule.' },
  ],
  model: {
    types: [
      t('svc', 'BookingService', 'class', ['addShow:booking', 'hold:booking', 'confirm:booking', 'cancel:booking', 'available:booking'], [['shows', 'show'], ['holds', 'hold'], ['bookings', 'bk'], ['pricing', 'price']]),
      t('show', 'Show', 'class', ['seat:seating'], [['seats', 'seat']]),
      t('seat', 'Seat', 'class', ['isFree:seating'], [['hold', 'hold']]),
      t('hold', 'SeatHold', 'class', ['live:seating']),
      t('bk', 'Booking', 'class', ['cancelled:booking']),
      t('price', 'PricingPolicy', 'interface', ['price:pricing']),
      t('tier', 'TierPricing', 'class', ['price:pricing'], [], ['price']),
    ],
  },
  patterns: [
    { name: 'Temporary reservation (hold with expiry)', where: 'SeatHold', why: 'Lets a customer pay without locking seats forever; expiry is evaluated lazily when a seat is checked.' },
    { name: 'Strategy', where: 'PricingPolicy', why: 'Weekend, matinee or dynamic prices without changing booking logic.' },
  ],
  simulate,
  code: [
    { src: 'return !this.confirmed && at < this.expiresAt;', what: 'A hold is live until its expiry time, unless already confirmed.', why: 'Expiry needs no timer: whoever looks at the seat checks the clock.', how: 'Strict < means a hold ends exactly at expiresAt.' },
    { src: 'return this.bookedBy === null && (this.hold === null || !this.hold.live(at));', what: 'The single definition of a free seat.', why: 'Every operation uses the same rule.', how: 'Expired holds count as free.' },
    { src: '// All seats or none: check every seat before holding any.', what: 'All-or-nothing holds.', why: 'Customers want seats together; a half hold is useless and blocks others.', how: 'Find the first unavailable seat; only if none, assign the hold to all.' },
    { src: "if (hold.user !== user) throw new Error(`Hold ${holdId} belongs to another user`);", what: 'Only the holder can confirm.', why: 'Hold ids must not be usable by others.', how: 'Treated as invalid input.' },
    { src: 'if (!hold.live(at)) return `refused: hold ${holdId} expired`;', what: 'Expired holds cannot be confirmed.', why: 'Someone else may already have those seats.', how: 'Checked before any seat changes.' },
  ],
  sample: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['A1', 'A2'], at: 0 }, { op: 'confirm', user: 'ana', hold: 'H1', at: 5 }],
  cases: [
    { name: 'hold and confirm', kind: 'example', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['A1', 'A2'], at: 0 }, { op: 'confirm', user: 'ana', hold: 'H1', at: 5 }, { op: 'available', show: 'S1', at: 5 }], expected: ['show S1', 'H1 held A1,A2 for ana until 10, total 300', 'B1 confirmed A1,A2 for ana, paid 300', 'free 7 of 9'], why: 'The basic flow.' },
    { name: 'competing customers and expiry', kind: 'failure', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['B1', 'C1'], at: 0 }, { op: 'hold', user: 'raj', show: 'S1', seats: ['C1'], at: 3 }, { op: 'hold', user: 'raj', show: 'S1', seats: ['C1'], at: 12 }, { op: 'confirm', user: 'ana', hold: 'H1', at: 13 }], expected: ['show S1', 'H1 held B1,C1 for ana until 10, total 400', 'refused: C1 not available', 'H2 held C1 for raj until 22, total 250', 'refused: hold H1 expired'], why: 'A live hold blocks others; an expired one does not, and cannot be confirmed.' },
    { name: 'cancel frees seats; all-or-nothing', kind: 'edge', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['A1', 'A2'], at: 0 }, { op: 'confirm', user: 'ana', hold: 'H1', at: 1 }, { op: 'hold', user: 'raj', show: 'S1', seats: ['A3', 'A2'], at: 2 }, { op: 'cancel', booking: 'B1' }, { op: 'available', show: 'S1', at: 2 }, { op: 'cancel', booking: 'B1' }], expected: ['show S1', 'H1 held A1,A2 for ana until 10, total 300', 'B1 confirmed A1,A2 for ana, paid 300', 'refused: A2 not available', 'B1 cancelled, refund 300', 'free 9 of 9', 'refused: B1 already cancelled'], why: 'A3 was free but is not held when A2 is taken.' },
  ],
  invalid: [
    { name: 'unknown seat', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['Z9'], at: 0 }], error: 'Unknown seat', why: 'Seats come from the map.' },
    { name: 'someone else’s hold', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: ['A1'], at: 0 }, { op: 'confirm', user: 'raj', hold: 'H1', at: 1 }], error: 'belongs to another user', why: 'Holds are personal.' },
    { name: 'empty selection', input: [s1, { op: 'hold', user: 'ana', show: 'S1', seats: [], at: 0 }], error: 'at least one seat', why: 'Nothing to hold.' },
  ],
  edgeCases: ['Confirming exactly at the expiry minute (refused).', 'One seat in the request already taken.', 'Cancelling twice.', 'Re-holding the customer’s own expired seats.'],
  extensions: ['Payment step between confirm request and booking (with failure handling).', 'Seat-gap rule: do not leave single empty seats.', 'Multiple screens and movies with a search by city.'],
  alternatives: [
    { name: 'Background job releasing holds', tradeoff: 'State always current; needs a scheduler and still races at the boundary.' },
    { name: 'Database row locks for the duration of payment', tradeoff: 'Simple consistency; long-held locks block everyone.' },
  ],
  tradeoffs: [
    { decision: 'Expiry', chose: 'Lazy check on access', gaveUp: 'Accurate free counts without a time argument.' },
    { decision: 'Partial holds', chose: 'Refused', gaveUp: 'Getting some seats when one is gone.' },
  ],
  hints: ['How long should a seat stay reserved while someone pays?', 'Write one function that answers “is this seat free at time t”.', 'Holds with expiry, all-or-nothing checks before assigning, bookings created only from live holds.'],
  rubric: [
    { dimension: 'Double booking', weak: 'Possible.', solid: 'Checked at confirm.', strong: 'Impossible by construction: hold first, confirm only live holds.' },
    { dimension: 'Expiry', weak: 'Seats locked forever.', solid: 'Timer job.', strong: 'Lazy expiry with a single “free” rule.' },
    { dimension: 'Atomicity', weak: 'Partial holds.', solid: 'Rollback on failure.', strong: 'Check-all-then-assign.' },
    { dimension: 'Model', weak: 'Seat booleans.', solid: 'Seat, hold, booking.', strong: 'Clear lifecycle from hold to booking to cancellation.' },
  ],
  requirementChanges: [
    { change: 'Payment may fail after confirm is pressed.', impact: 'Booking cannot be created until payment succeeds.', response: 'Confirm starts payment while extending the hold; on success create the booking, on failure keep or release the hold.' },
    { change: 'Group bookings must sit together in one row.', impact: 'Selection becomes a search.', response: 'A SeatFinder strategy that returns N adjacent free seats in one row, then the normal hold.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Hold made at minute 4. Is it live at minute 14?', options: ['Yes', 'No'], answer: 1, why: 'Expiry is at 14 and live means strictly before.' },
    { competency: 'conceptual', prompt: 'Why check all seats before holding any?', answer: 'Otherwise a failed request would leave some seats held, blocking others for nothing; checking first makes the hold all-or-nothing.', why: 'Atomicity.' },
  ],
};
