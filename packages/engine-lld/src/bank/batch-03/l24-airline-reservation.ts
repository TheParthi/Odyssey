import { lldCredit, t, type LldProblem } from '../types.js';

export type AirOp =
  | { readonly op: 'flight'; readonly id: string; readonly route: string; readonly rows: number; readonly business: number; readonly width: number; readonly fare: number }
  | { readonly op: 'book'; readonly passenger: string; readonly flight: string; readonly seat?: string; readonly cabin?: Cabin }
  | { readonly op: 'change'; readonly booking: string; readonly seat: string }
  | { readonly op: 'cancel'; readonly booking: string; readonly daysBefore: number }
  | { readonly op: 'manifest'; readonly flight: string };

export type Cabin = 'business' | 'economy';

class Seat {
  holder: Booking | null = null;
  constructor(readonly code: string, readonly row: number, readonly cabin: Cabin, readonly window: boolean) {}
  isFree(): boolean {
    return this.holder === null;
  }
}

class Booking {
  status: 'confirmed' | 'waitlisted' | 'cancelled' = 'confirmed';
  paid = 0;
  seat: Seat | null = null;
  constructor(readonly id: string, readonly passenger: string, readonly flight: Flight, public cabin: Cabin) {}
  confirm(seat: Seat): void {
    seat.holder = this;
    this.seat = seat;
    this.status = 'confirmed';
    this.paid = this.flight.fare(seat.cabin);
  }
}

class Flight {
  readonly seats: Seat[] = [];
  readonly waitlist: Booking[] = [];
  constructor(readonly id: string, readonly route: string, rows: number, business: number, width: number, readonly economyFare: number) {
    if (!Number.isInteger(width) || width < 2 || width > 6) throw new Error('Width must be 2 to 6 seats');
    if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(business) || business < 0 || business > rows) throw new Error('Rows and business rows do not fit');
    const letters = 'ABCDEF'.slice(0, width);
    for (let r = 1; r <= rows; r += 1) {
      for (const [i, l] of [...letters].entries()) this.seats.push(new Seat(`${String(r)}${l}`, r, r <= business ? 'business' : 'economy', i === 0 || i === width - 1));
    }
  }
  fare(cabin: Cabin): number {
    return cabin === 'business' ? this.economyFare * 3 : this.economyFare;
  }
  seat(code: string): Seat {
    const s = this.seats.find((x) => x.code === code);
    if (s === undefined) throw new Error(`No seat ${code} on ${this.id}`);
    return s;
  }
}

/** Chooses a free seat in a cabin when the passenger did not pick one. */
interface SeatAssignment {
  pick(flight: Flight, cabin: Cabin): Seat | null;
}

class WindowFirst implements SeatAssignment {
  pick(flight: Flight, cabin: Cabin): Seat | null {
    const free = flight.seats.filter((s) => s.cabin === cabin && s.isFree());
    return free.find((s) => s.window) ?? free[0] ?? null;
  }
}

/** How much of the paid amount is returned on cancellation. */
interface RefundPolicy {
  percent(daysBefore: number): number;
}

class TieredRefund implements RefundPolicy {
  percent(daysBefore: number): number {
    if (daysBefore >= 7) return 100;
    return daysBefore >= 1 ? 50 : 0;
  }
}

class ReservationSystem {
  private readonly flights = new Map<string, Flight>();
  private readonly bookings: Booking[] = [];
  constructor(private readonly assignment: SeatAssignment, private readonly refunds: RefundPolicy) {}

  addFlight(f: Flight): string {
    if (this.flights.has(f.id)) throw new Error(`Duplicate flight ${f.id}`);
    this.flights.set(f.id, f);
    const biz = f.seats.filter((s) => s.cabin === 'business').length;
    return `${f.id} ${f.route}: ${String(f.seats.length)} seats (${String(biz)} business), economy ${String(f.fare('economy'))}, business ${String(f.fare('business'))}`;
  }

  book(passenger: string, flightId: string, seatCode: string | undefined, cabin: Cabin | undefined): string {
    const f = this.flight(flightId);
    if ((seatCode === undefined) === (cabin === undefined)) throw new Error('Give either a seat or a cabin');
    const chosen = seatCode === undefined ? null : f.seat(seatCode);
    const existing = this.bookings.find((b) => b.flight === f && b.passenger === passenger && b.status !== 'cancelled');
    if (existing !== undefined) return `refused: ${passenger} is already booked on ${f.id} (${existing.id})`;
    if (chosen !== null && !chosen.isFree()) return `refused: seat ${chosen.code} on ${f.id} is taken`;
    const wanted = chosen?.cabin ?? cabin ?? 'economy';
    const booking = new Booking(`B${String(this.bookings.length + 1)}`, passenger, f, wanted);
    this.bookings.push(booking);
    const seat = chosen ?? this.assignment.pick(f, wanted);
    if (seat === null) {
      // Full cabin: join the queue; nothing is charged until a seat is confirmed.
      booking.status = 'waitlisted';
      f.waitlist.push(booking);
      return `${booking.id}: ${passenger} waitlisted on ${f.id} ${wanted} (position ${String(f.waitlist.filter((b) => b.cabin === wanted).length)})`;
    }
    booking.confirm(seat);
    return `${booking.id}: ${passenger} on ${f.id} seat ${seat.code} (${wanted}, ${String(booking.paid)})`;
  }

  change(id: string, code: string): string {
    const b = this.booking(id);
    if (b.status !== 'confirmed' || b.seat === null) return `refused: ${id} is ${b.status}`;
    const target = b.flight.seat(code);
    if (!target.isFree()) return `refused: seat ${code} on ${b.flight.id} is taken`;
    if (b.cabin === 'business' && target.cabin === 'economy') return `refused: ${id} cannot move from business to economy online`;
    const from = b.seat.code;
    const extra = b.flight.fare(target.cabin) - b.flight.fare(b.cabin);
    const vacated = b.seat;
    vacated.holder = null;
    target.holder = b;
    b.seat = target;
    b.paid += extra;
    const was = b.cabin;
    b.cabin = target.cabin;
    const note = this.promote(b.flight, vacated.cabin);
    const head = extra > 0 ? `${id}: seat ${from} → ${code} (upgrade from ${was}, paid ${String(extra)})` : `${id}: seat ${from} → ${code}`;
    return [head, ...note].join(' | ');
  }

  cancel(id: string, daysBefore: number): string {
    if (!Number.isInteger(daysBefore) || daysBefore < 0) throw new Error('Days before departure must be a whole number of at least 0');
    const b = this.booking(id);
    if (b.status === 'cancelled') return `refused: ${id} is already cancelled`;
    if (b.status === 'waitlisted') {
      b.status = 'cancelled';
      b.flight.waitlist.splice(b.flight.waitlist.indexOf(b), 1);
      return `${id} removed from the waitlist`;
    }
    const pct = this.refunds.percent(daysBefore);
    const refund = Math.floor((b.paid * pct) / 100);
    const seat = b.seat;
    if (seat !== null) seat.holder = null;
    b.seat = null;
    b.status = 'cancelled';
    const note = this.promote(b.flight, b.cabin);
    return [`${id} cancelled; refund ${String(refund)} (${String(pct)}%)`, ...note].join(' | ');
  }

  manifest(flightId: string): string {
    const f = this.flight(flightId);
    const taken = f.seats.filter((s) => s.holder !== null);
    const list = taken.map((s) => `${s.code} ${s.holder?.passenger ?? ''} ${s.holder?.id ?? ''}`).join(', ');
    const queue = f.waitlist.length === 0 ? '' : `; waitlist ${f.waitlist.map((b) => `${b.passenger} ${b.id}`).join(', ')}`;
    return `${f.id}: ${list === '' ? 'empty' : list}; ${String(taken.length)} of ${String(f.seats.length)} seats taken${queue}`;
  }

  /** A seat freed in a cabin goes to the first passenger waiting for that cabin. */
  private promote(f: Flight, cabin: Cabin): string[] {
    const next = f.waitlist.find((b) => b.cabin === cabin);
    if (next === undefined) return [];
    const seat = this.assignment.pick(f, cabin);
    if (seat === null) return [];
    f.waitlist.splice(f.waitlist.indexOf(next), 1);
    next.confirm(seat);
    return [`${next.id}: ${next.passenger} confirmed in seat ${seat.code}`];
  }
  private flight(id: string): Flight {
    const f = this.flights.get(id);
    if (f === undefined) throw new Error(`Unknown flight ${id}`);
    return f;
  }
  private booking(id: string): Booking {
    const b = this.bookings.find((x) => x.id === id);
    if (b === undefined) throw new Error(`Unknown booking ${id}`);
    return b;
  }
}

function simulate(ops: ReadonlyArray<AirOp>): string[] {
  const system = new ReservationSystem(new WindowFirst(), new TieredRefund());
  return ops.map((o) => {
    switch (o.op) {
      case 'flight':
        if (!Number.isInteger(o.fare) || o.fare < 1) throw new Error('Fare must be a positive whole number');
        return system.addFlight(new Flight(o.id, o.route, o.rows, o.business, o.width, o.fare));
      case 'book':
        return system.book(o.passenger, o.flight, o.seat, o.cabin);
      case 'change':
        return system.change(o.booking, o.seat);
      case 'cancel':
        return system.cancel(o.booking, o.daysBefore);
      case 'manifest':
        return system.manifest(o.flight);
    }
  });
}

const source = { number: 24, title: 'Airline Reservation', level: 'Advanced', origin: 'owner-brief' } as const;
const flight = (id: string, route: string, rows: number, business: number, width: number, fare: number): AirOp => ({ op: 'flight', id, route, rows, business, width, fare });
const bookCabin = (passenger: string, f: string, cabin: Cabin): AirOp => ({ op: 'book', passenger, flight: f, cabin });
const bookSeat = (passenger: string, f: string, seat: string): AirOp => ({ op: 'book', passenger, flight: f, seat });
const cancel = (booking: string, daysBefore: number): AirOp => ({ op: 'cancel', booking, daysBefore });

export const l24: LldProblem<ReadonlyArray<AirOp>, string[]> = {
  id: 'lld-24',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD airline reservation', url: 'https://www.techinterview.org/post/3233472320/lld-airline-reservation/' },
    { label: 'awesome-low-level-design — airline management system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/airline-management-system.md' },
  ]),
  statement:
    'Design seat reservation for an airline: each flight has a seat map with business rows in front and economy behind; passengers book a specific seat or just a cabin (window seats first), join a waitlist when the cabin is full, change seats (paying the difference for an upgrade), and cancel with a refund that depends on how many days remain. A freed seat goes automatically to the first passenger waiting for that cabin.',
  functional: [
    'Create flights with rows, business rows, seats per row and an economy fare (business = 3×).',
    'Book a named seat or a cabin; auto-assign window seats first.',
    'Waitlist per cabin when full; promote automatically when a seat frees.',
    'Change seat; upgrades pay the difference; downgrades are refused online.',
    'Cancel with a tiered refund (100% ≥7 days, 50% 1–6 days, 0% on the day).',
    'Print a manifest with the waitlist.',
  ],
  nonFunctional: ['A seat is never held by two bookings.', 'Refund and seat-assignment rules are replaceable.', 'One active booking per passenger per flight.'],
  clarifying: [
    { question: 'Is waitlisting paid?', assumption: 'No; the fare is charged when a seat is confirmed.' },
    { question: 'Does a business cancellation promote an economy waitlister?', assumption: 'No; waitlists are per cabin.' },
    { question: 'Refund basis after an upgrade?', assumption: 'Everything paid, including the upgrade difference.' },
    { question: 'Can a passenger hold two seats on one flight?', assumption: 'No.' },
  ],
  entities: [
    { name: 'ReservationSystem', responsibility: 'Facade: flights, bookings, changes, cancellations, promotions.' },
    { name: 'Flight', responsibility: 'Seat map, fares and waitlist.' },
    { name: 'Seat', responsibility: 'Code, row, cabin, window flag and its holder.' },
    { name: 'Booking', responsibility: 'Passenger, cabin, seat, amount paid and status.' },
    { name: 'SeatAssignment', responsibility: 'Chooses a seat when none was named.' },
    { name: 'WindowFirst', responsibility: 'First free window seat, else first free seat.' },
    { name: 'RefundPolicy', responsibility: 'Refund percentage for days before departure.' },
    { name: 'TieredRefund', responsibility: '100 / 50 / 0 by days remaining.' },
  ],
  relationships: [
    { from: 'ReservationSystem', to: 'Flight', kind: 'composition', multiplicity: '1 → 0..*', why: 'All scheduled flights.' },
    { from: 'ReservationSystem', to: 'Booking', kind: 'composition', multiplicity: '1 → 0..*', why: 'Every booking ever made.' },
    { from: 'Flight', to: 'Seat', kind: 'composition', multiplicity: '1 → rows × width', why: 'The seat map belongs to the flight.' },
    { from: 'Flight', to: 'Booking', kind: 'aggregation', multiplicity: '1 → 0..* (waitlist)', why: 'Queue of waiting bookings.' },
    { from: 'Booking', to: 'Seat', kind: 'association', multiplicity: '1 → 0..1', why: 'None while waitlisted or cancelled.' },
    { from: 'ReservationSystem', to: 'SeatAssignment', kind: 'association', multiplicity: '1 → 1', why: 'Auto-assignment rule.' },
    { from: 'ReservationSystem', to: 'RefundPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Cancellation refund rule.' },
    { from: 'WindowFirst', to: 'SeatAssignment', kind: 'realization', multiplicity: '', why: 'One assignment rule.' },
    { from: 'TieredRefund', to: 'RefundPolicy', kind: 'realization', multiplicity: '', why: 'One refund rule.' },
  ],
  model: {
    types: [
      t('sys', 'ReservationSystem', 'class', ['addFlight:reservations', 'book:reservations', 'change:reservations', 'cancel:reservations', 'manifest:reservations', '-promote:reservations'], [['flights', 'fl'], ['bookings', 'bk'], ['assignment', 'assign'], ['refunds', 'refund']]),
      t('fl', 'Flight', 'class', ['fare:pricing', 'seat:seating'], [['seats', 'seat'], ['waitlist', 'bk']]),
      t('seat', 'Seat', 'class', ['isFree:seating'], [['holder', null]]),
      t('bk', 'Booking', 'class', ['confirm:seating'], [['seat', 'seat'], ['flight', null]]),
      t('assign', 'SeatAssignment', 'interface', ['pick:seating']),
      t('win', 'WindowFirst', 'class', ['pick:seating'], [], ['assign']),
      t('refund', 'RefundPolicy', 'interface', ['percent:refunds']),
      t('tier', 'TieredRefund', 'class', ['percent:refunds'], [], ['refund']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'SeatAssignment and RefundPolicy', why: 'Airlines change fare rules and seating preferences per route and season; the booking flow stays the same.' },
    { name: 'Facade', where: 'ReservationSystem', why: 'Agents and apps call five operations; seat maps and queues stay internal.' },
    { name: 'Queue (FIFO waitlist)', where: 'Flight.waitlist', why: 'Fairness: first to wait is first to be seated, per cabin.' },
  ],
  simulate,
  code: [
    { src: "for (const [i, l] of [...letters].entries()) this.seats.push(new Seat(`${String(r)}${l}`, r, r <= business ? 'business' : 'economy', i === 0 || i === width - 1));", what: 'Builds the seat map.', why: 'Cabin and window flag are properties of the seat.', how: 'Front rows are business; first and last letters are windows.' },
    { src: 'return free.find((s) => s.window) ?? free[0] ?? null;', what: 'Window first, else any free seat.', why: 'A common preference, kept replaceable.', how: 'Seats are in row order, so the frontmost window wins.' },
    { src: '// Full cabin: join the queue; nothing is charged until a seat is confirmed.', what: 'Waitlisting.', why: 'Charging for a seat you might never get causes refunds and disputes.', how: 'paid stays 0 until confirm().' },
    { src: 'const extra = b.flight.fare(target.cabin) - b.flight.fare(b.cabin);', what: 'Fare difference on a seat change.', why: 'Upgrades pay the gap; same-cabin moves are free.', how: 'Downgrades are refused before this line.' },
    { src: 'const refund = Math.floor((b.paid * pct) / 100);', what: 'Refund from the policy percentage.', why: 'Whole units; rounding down favours no one unexpectedly.', how: 'Based on everything paid.' },
    { src: '/** A seat freed in a cabin goes to the first passenger waiting for that cabin. */', what: 'Automatic promotion.', why: 'No seat sits empty while someone waits.', how: 'Called after cancellations and seat changes.' },
  ],
  sample: [flight('F1', 'BLR-DEL', 3, 1, 4, 100), bookCabin('ana', 'F1', 'economy')],
  cases: [
    {
      name: 'auto-assign, named seat, upgrade, cancel, manifest',
      kind: 'example',
      input: [flight('F1', 'BLR-DEL', 3, 1, 4, 100), bookCabin('ana', 'F1', 'economy'), bookCabin('bo', 'F1', 'economy'), bookSeat('cy', 'F1', '1B'), { op: 'change', booking: 'B1', seat: '1A' }, cancel('B2', 10), { op: 'manifest', flight: 'F1' }],
      expected: [
        'F1 BLR-DEL: 12 seats (4 business), economy 100, business 300',
        'B1: ana on F1 seat 2A (economy, 100)',
        'B2: bo on F1 seat 2D (economy, 100)',
        'B3: cy on F1 seat 1B (business, 300)',
        'B1: seat 2A → 1A (upgrade from economy, paid 200)',
        'B2 cancelled; refund 100 (100%)',
        'F1: 1A ana B1, 1B cy B3; 2 of 12 seats taken',
      ],
      why: 'Economy windows in row 2 are A and D; ana pays 300 − 100 to move to business; 10 days out refunds in full.',
    },
    {
      name: 'waitlist and automatic promotion',
      kind: 'edge',
      input: [flight('F2', 'MAA-BOM', 2, 1, 2, 80), bookCabin('ana', 'F2', 'economy'), bookCabin('bo', 'F2', 'economy'), bookCabin('cy', 'F2', 'economy'), bookCabin('dev', 'F2', 'economy'), cancel('B1', 3), cancel('B4', 0), { op: 'manifest', flight: 'F2' }],
      expected: [
        'F2 MAA-BOM: 4 seats (2 business), economy 80, business 240',
        'B1: ana on F2 seat 2A (economy, 80)',
        'B2: bo on F2 seat 2B (economy, 80)',
        'B3: cy waitlisted on F2 economy (position 1)',
        'B4: dev waitlisted on F2 economy (position 2)',
        'B1 cancelled; refund 40 (50%) | B3: cy confirmed in seat 2A',
        'B4 removed from the waitlist',
        'F2: 2A cy B3, 2B bo B2; 2 of 4 seats taken',
      ],
      why: 'Business seats are free but cy asked for economy, so cy waits; the freed 2A goes to cy, the first in the economy queue.',
    },
    {
      name: 'taken seat, duplicate passenger, downgrade, double cancel',
      kind: 'failure',
      input: [flight('F3', 'DEL-GOI', 2, 1, 2, 50), bookSeat('ana', 'F3', '1A'), bookCabin('ana', 'F3', 'economy'), bookSeat('bo', 'F3', '1A'), { op: 'change', booking: 'B1', seat: '2A' }, cancel('B1', 0), cancel('B1', 5), { op: 'change', booking: 'B1', seat: '2A' }],
      expected: [
        'F3 DEL-GOI: 4 seats (2 business), economy 50, business 150',
        'B1: ana on F3 seat 1A (business, 150)',
        'refused: ana is already booked on F3 (B1)',
        'refused: seat 1A on F3 is taken',
        'refused: B1 cannot move from business to economy online',
        'B1 cancelled; refund 0 (0%)',
        'refused: B1 is already cancelled',
        'refused: B1 is cancelled',
      ],
      why: 'Refusals create no booking. A same-day cancellation refunds nothing; a cancelled booking cannot be changed.',
    },
  ],
  invalid: [
    { name: 'seat not on the map', input: [flight('F1', 'X-Y', 2, 1, 2, 50), bookSeat('ana', 'F1', '9Z')], error: 'No seat 9Z', why: 'Only real seats can be booked.' },
    { name: 'both seat and cabin', input: [flight('F1', 'X-Y', 2, 1, 2, 50), { op: 'book', passenger: 'ana', flight: 'F1', seat: '1A', cabin: 'economy' }], error: 'either a seat or a cabin', why: 'Ambiguous request.' },
    { name: 'too wide', input: [flight('F1', 'X-Y', 2, 1, 9, 50)], error: 'Width must be 2 to 6', why: 'Seat letters A–F only.' },
    { name: 'unknown booking', input: [cancel('B7', 3)], error: 'Unknown booking', why: 'No such booking.' },
  ],
  edgeCases: ['A seat change frees a seat that a waitlisted passenger of that cabin should get.', 'A business cancellation with only economy waitlisters.', 'A flight with no business rows.', 'A waitlisted passenger cancels (no refund, nothing was paid).'],
  extensions: ['Seat holds that expire if payment is not completed in 10 minutes.', 'Multi-leg itineraries booked atomically.', 'Overbooking by a forecast no-show rate, with denied-boarding compensation.', 'Dynamic fares by remaining seats.'],
  alternatives: [
    { name: 'Charge waitlisters up front and refund if not seated', tradeoff: 'Commits demand, but creates refunds and unhappy customers.' },
    { name: 'One waitlist for the whole flight', tradeoff: 'Simpler; wrong cabin offers must be skipped or declined.' },
  ],
  tradeoffs: [
    { decision: 'Promotion', chose: 'Automatic, FIFO per cabin', gaveUp: 'Priority by loyalty tier.' },
    { decision: 'Downgrades', chose: 'Refused online', gaveUp: 'Self-service partial refunds.' },
  ],
  hints: [
    'What belongs to a seat, and what belongs to a booking? Which one points to the other?',
    'When a seat becomes free, who should hear about it?',
    'A Flight owns Seats and a waitlist; Booking points to its Seat; strategies choose seats and refunds; a promote step runs whenever a seat frees.',
  ],
  rubric: [
    { dimension: 'Model', weak: 'Seat count only.', solid: 'Seat objects.', strong: 'Seat map with cabin and window flags; bookings linked both ways.' },
    { dimension: 'Waitlist', weak: 'Absent.', solid: 'One queue.', strong: 'Per-cabin FIFO with automatic promotion from every freeing path.' },
    { dimension: 'Money', weak: 'Ignored.', solid: 'Fares.', strong: 'Upgrade differences and policy-driven refunds on amount paid.' },
    { dimension: 'Rules', weak: 'Hard-coded.', solid: 'Some guards.', strong: 'Strategies plus explicit refusals for duplicates and downgrades.' },
  ],
  requirementChanges: [
    { change: 'Gold members jump the waitlist.', impact: 'Promotion order changes.', response: 'Sort the cabin queue by tier then time inside promote().' },
    { change: 'Refunds become 80/40/0 for a sale fare.', impact: 'New policy per booking.', response: 'Store the policy on the booking at purchase; TieredRefund gets parameters.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Economy fare 100, business 300. A passenger upgrades economy → business, then cancels 3 days before. Refund?', options: ['150', '50', '300'], answer: 0, why: 'Paid 100 + 200 = 300; 50% = 150.' },
    { competency: 'diagnostic', prompt: 'A cancellation freed a seat but a waitlisted passenger stayed waiting. Name a likely cause.', answer: 'The seat was freed by a path (e.g. a seat change) that did not call the promotion step, or the waitlister was waiting for the other cabin.', why: 'Every freeing path must promote.' },
  ],
};
