import { lldCredit, t, type LldProblem } from '../types.js';

type RoomType = 'single' | 'double' | 'suite';

export type HotelOp =
  | { readonly op: 'room'; readonly no: string; readonly type: string }
  | { readonly op: 'reserve'; readonly guest: string; readonly type: string; readonly from: number; readonly to: number }
  | { readonly op: 'available'; readonly type: string; readonly from: number; readonly to: number }
  | { readonly op: 'cancel'; readonly res: string; readonly day: number }
  | { readonly op: 'checkin'; readonly res: string; readonly day: number }
  | { readonly op: 'checkout'; readonly res: string };

class RateCard {
  private readonly nightly: Readonly<Record<RoomType, number>> = { single: 100, double: 150, suite: 300 };
  parse(type: string): RoomType {
    if (type !== 'single' && type !== 'double' && type !== 'suite') throw new Error(`Unknown room type ${type}`);
    return type;
  }
  rate(type: RoomType): number {
    return this.nightly[type];
  }
}

class Room {
  constructor(readonly no: string, readonly type: RoomType) {}
}

type Status = 'booked' | 'checked-in' | 'checked-out' | 'cancelled';

class Reservation {
  status: Status = 'booked';
  constructor(
    readonly id: string,
    readonly guest: string,
    readonly room: Room,
    readonly from: number,
    readonly to: number,
    readonly nightly: number,
  ) {}
  nights(): number {
    return this.to - this.from;
  }
  /** Half-open stays [from, to): a guest leaving on day 5 does not clash with one arriving on day 5. */
  overlaps(from: number, to: number): boolean {
    return this.status !== 'cancelled' && this.status !== 'checked-out' && this.from < to && from < this.to;
  }
}

interface CancellationPolicy {
  fee(r: Reservation, day: number): number;
}

/** Free until two days before arrival; after that, the first night is charged. */
class TwoDayPolicy implements CancellationPolicy {
  fee(r: Reservation, day: number): number {
    return r.from - day >= 2 ? 0 : r.nightly;
  }
}

class Hotel {
  private readonly rooms: Room[] = [];
  private readonly reservations = new Map<string, Reservation>();
  private seq = 1;
  constructor(private readonly rates: RateCard, private readonly policy: CancellationPolicy) {}

  addRoom(no: string, type: string): string {
    if (this.rooms.some((r) => r.no === no)) throw new Error(`Room ${no} already exists`);
    this.rooms.push(new Room(no, this.rates.parse(type)));
    return `room ${no}`;
  }
  private freeRooms(type: RoomType, from: number, to: number): Room[] {
    if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from) throw new Error('Stay must be at least one night');
    const busy = [...this.reservations.values()];
    return this.rooms.filter((room) => room.type === type && !busy.some((r) => r.room === room && r.overlaps(from, to)));
  }
  reserve(guest: string, typeName: string, from: number, to: number): string {
    const type = this.rates.parse(typeName);
    const room = this.freeRooms(type, from, to)[0];
    if (room === undefined) return `refused: no ${type} free for days ${String(from)}–${String(to)}`;
    const r = new Reservation(`R${String(this.seq++)}`, guest, room, from, to, this.rates.rate(type));
    this.reservations.set(r.id, r);
    return `${r.id}: room ${room.no} (${type}) days ${String(from)}–${String(to)}, ${String(r.nights())} nights, ${String(r.nights() * r.nightly)}`;
  }
  available(typeName: string, from: number, to: number): string {
    return `${String(this.freeRooms(this.rates.parse(typeName), from, to).length)} free`;
  }
  cancel(id: string, day: number): string {
    const r = this.get(id);
    if (r.status !== 'booked') return `refused: ${id} is ${r.status}`;
    r.status = 'cancelled';
    return `${id} cancelled, fee ${String(this.policy.fee(r, day))}`;
  }
  checkIn(id: string, day: number): string {
    const r = this.get(id);
    if (r.status !== 'booked') return `refused: ${id} is ${r.status}`;
    if (day !== r.from) return `refused: ${id} starts on day ${String(r.from)}`;
    r.status = 'checked-in';
    return `${id} checked in`;
  }
  checkOut(id: string): string {
    const r = this.get(id);
    if (r.status !== 'checked-in') return `refused: ${id} is ${r.status}`;
    r.status = 'checked-out';
    return `${id} checked out, total ${String(r.nights() * r.nightly)}`;
  }
  private get(id: string): Reservation {
    const r = this.reservations.get(id);
    if (r === undefined) throw new Error(`Unknown reservation ${id}`);
    return r;
  }
}

function simulate(ops: ReadonlyArray<HotelOp>): string[] {
  const hotel = new Hotel(new RateCard(), new TwoDayPolicy());
  return ops.map((o) => {
    switch (o.op) {
      case 'room':
        return hotel.addRoom(o.no, o.type);
      case 'reserve':
        return hotel.reserve(o.guest, o.type, o.from, o.to);
      case 'available':
        return hotel.available(o.type, o.from, o.to);
      case 'cancel':
        return hotel.cancel(o.res, o.day);
      case 'checkin':
        return hotel.checkIn(o.res, o.day);
      case 'checkout':
        return hotel.checkOut(o.res);
    }
  });
}

const source = { number: 13, title: 'Hotel Reservation', level: 'Intermediate', origin: 'owner-brief' } as const;
const rooms: ReadonlyArray<HotelOp> = [
  { op: 'room', no: '101', type: 'double' },
  { op: 'room', no: '102', type: 'double' },
  { op: 'room', no: '201', type: 'suite' },
];
const roomsOut = ['room 101', 'room 102', 'room 201'];
const anaR1: HotelOp = { op: 'reserve', guest: 'ana', type: 'double', from: 3, to: 5 };
const anaR1Out = 'R1: room 101 (double) days 3–5, 2 nights, 300';

export const l13: LldProblem<ReadonlyArray<HotelOp>, string[]> = {
  id: 'lld-13',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD hotel reservation system', url: 'https://www.techinterview.org/post/3233464423/lld-hotel-reservation-system/' },
    { label: 'awesome-low-level-design — Hotel Management System', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/hotel-management-system.md' },
  ]),
  statement:
    'Design hotel reservations: guests book a room type for a range of nights and get a specific room that is free for the whole stay; they may cancel (free until two days before arrival, otherwise one night is charged), check in on the arrival day and check out to settle the bill.',
  functional: ['Add rooms with a type.', 'Reserve a type for nights [from, to), assigning a free room.', 'Report how many rooms of a type are free for a range.', 'Cancel with a policy fee; check in on the arrival day; check out with the total.'],
  nonFunctional: ['A room is never double-booked for any night.', 'Rates and cancellation rules can change without touching reservation logic.'],
  clarifying: [
    { question: 'How are dates represented?', assumption: 'Day numbers; a stay covers nights from ≤ n < to.' },
    { question: 'Same-day turnover?', assumption: 'Allowed: checking out on day 5 and checking in on day 5 do not clash.' },
    { question: 'Room choice?', assumption: 'The first free room of the type, in the order rooms were added.' },
  ],
  entities: [
    { name: 'Hotel', responsibility: 'Facade: reservations, availability and the stay lifecycle.' },
    { name: 'Room', responsibility: 'Number and type.' },
    { name: 'Reservation', responsibility: 'Guest, room, nights, rate and status; knows if it overlaps a range.' },
    { name: 'RateCard', responsibility: 'Valid room types and their nightly rates.' },
    { name: 'CancellationPolicy', responsibility: 'The cancellation fee rule.' },
    { name: 'TwoDayPolicy', responsibility: 'Free until two days before, else one night.' },
  ],
  relationships: [
    { from: 'Hotel', to: 'Room', kind: 'composition', multiplicity: '1 → 0..*', why: 'Rooms belong to the hotel.' },
    { from: 'Hotel', to: 'Reservation', kind: 'composition', multiplicity: '1 → 0..*', why: 'Reservations are created and kept by the hotel.' },
    { from: 'Reservation', to: 'Room', kind: 'association', multiplicity: '0..* → 1', why: 'Each reservation is for one room; a room has many over time.' },
    { from: 'Hotel', to: 'RateCard', kind: 'association', multiplicity: '1 → 1', why: 'Prices come from the rate card.' },
    { from: 'Hotel', to: 'CancellationPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Fees come from the policy.' },
    { from: 'TwoDayPolicy', to: 'CancellationPolicy', kind: 'realization', multiplicity: '', why: 'One cancellation rule.' },
  ],
  model: {
    types: [
      t('hotel', 'Hotel', 'class', ['addRoom:reservations', 'reserve:reservations', 'available:reservations', 'cancel:reservations', 'checkIn:reservations', 'checkOut:reservations'], [['rooms', 'room'], ['reservations', 'res'], ['rates', 'rates'], ['policy', 'pol']]),
      t('room', 'Room', 'class', ['type:inventory']),
      t('res', 'Reservation', 'class', ['nights:stay', 'overlaps:stay'], [['room', 'room']]),
      t('rates', 'RateCard', 'class', ['parse:pricing', 'rate:pricing']),
      t('pol', 'CancellationPolicy', 'interface', ['fee:policy']),
      t('two', 'TwoDayPolicy', 'class', ['fee:policy'], [], ['pol']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'CancellationPolicy', why: 'Hotels vary cancellation rules by season and rate plan; the hotel only asks for a fee.' },
    { name: 'Lifecycle state on the entity', where: 'Reservation.status', why: 'Which actions are allowed depends on where the stay is in its lifecycle.' },
  ],
  simulate,
  code: [
    { src: 'return this.status !== \'cancelled\' && this.status !== \'checked-out\' && this.from < to && from < this.to;', what: 'Half-open interval overlap, ignoring finished stays.', why: 'Two ranges [a,b) and [c,d) clash exactly when a < d and c < b.', how: 'Back-to-back stays share a boundary day without clashing.' },
    { src: 'return r.from - day >= 2 ? 0 : r.nightly;', what: 'Cancellation fee rule.', why: 'Late cancellations cost the hotel a sellable night.', how: 'Days before arrival compared with the threshold.' },
    { src: "if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from) throw new Error('Stay must be at least one night');", what: 'Validates the range once for reserve and availability.', why: 'A zero-night stay would overlap nothing and break pricing.', how: 'Throws as invalid input.' },
    { src: 'const room = this.freeRooms(type, from, to)[0];', what: 'First room free for every night of the stay.', why: 'Assigning a room at booking time makes double-booking checkable.', how: 'freeRooms filters by type and overlaps.', alternative: 'Book by type and assign rooms at check-in (more flexible, needs a count check per night).' },
    { src: "if (day !== r.from) return `refused: ${id} starts on day ${String(r.from)}`;", what: 'Check-in only on the arrival day.', why: 'Early arrival would occupy a night not paid for.', how: 'A refusal, not an error.' },
  ],
  sample: [...rooms, anaR1, { op: 'reserve', guest: 'raj', type: 'double', from: 4, to: 6 }],
  cases: [
    { name: 'assignment and back-to-back stays', kind: 'example', input: [...rooms, anaR1, { op: 'reserve', guest: 'raj', type: 'double', from: 4, to: 6 }, { op: 'reserve', guest: 'kim', type: 'double', from: 4, to: 5 }, { op: 'reserve', guest: 'kim', type: 'double', from: 5, to: 7 }], expected: [...roomsOut, anaR1Out, 'R2: room 102 (double) days 4–6, 2 nights, 300', 'refused: no double free for days 4–5', 'R3: room 101 (double) days 5–7, 2 nights, 300'], why: 'Overlap check per room; day 5 departure frees 101 for a day 5 arrival.' },
    { name: 'availability and late cancellation', kind: 'edge', input: [...rooms, anaR1, { op: 'available', type: 'double', from: 1, to: 3 }, { op: 'available', type: 'double', from: 4, to: 5 }, { op: 'reserve', guest: 'raj', type: 'suite', from: 10, to: 13 }, { op: 'cancel', res: 'R2', day: 9 }, { op: 'cancel', res: 'R1', day: 1 }, { op: 'cancel', res: 'R1', day: 1 }], expected: [...roomsOut, anaR1Out, '2 free', '1 free', 'R2: room 201 (suite) days 10–13, 3 nights, 900', 'R2 cancelled, fee 300', 'R1 cancelled, fee 0', 'refused: R1 is cancelled'], why: 'Exactly two days before is free; one day before costs a night.' },
    { name: 'stay lifecycle', kind: 'failure', input: [...rooms, anaR1, { op: 'checkin', res: 'R1', day: 2 }, { op: 'checkin', res: 'R1', day: 3 }, { op: 'cancel', res: 'R1', day: 3 }, { op: 'checkout', res: 'R1' }, { op: 'checkout', res: 'R1' }], expected: [...roomsOut, anaR1Out, 'refused: R1 starts on day 3', 'R1 checked in', 'refused: R1 is checked-in', 'R1 checked out, total 300', 'refused: R1 is checked-out'], why: 'Each action only in the right state.' },
  ],
  invalid: [
    { name: 'zero-night stay', input: [...rooms, { op: 'reserve', guest: 'a', type: 'double', from: 4, to: 4 }], error: 'at least one night', why: 'A stay has nights.' },
    { name: 'unknown type', input: [...rooms, { op: 'reserve', guest: 'a', type: 'villa', from: 1, to: 2 }], error: 'Unknown room type', why: 'Types come from the rate card.' },
    { name: 'duplicate room', input: [...rooms, { op: 'room', no: '101', type: 'suite' }], error: 'already exists', why: 'Room numbers are unique.' },
  ],
  edgeCases: ['Arrival on the day another guest leaves.', 'Cancelling exactly two days before.', 'Checking out twice.', 'Availability for a range that only partly overlaps a booking.'],
  extensions: ['Rate per night varying by season (weekend surcharge).', 'Room upgrades when a type is full.', 'Overbooking with a limit and a walk policy.'],
  alternatives: [
    { name: 'Per-night occupancy calendar per room', tradeoff: 'O(1) per-night checks; storage grows with days.' },
    { name: 'Book by type, assign room at check-in', tradeoff: 'Better room utilisation; must check type counts per night at booking.' },
  ],
  tradeoffs: [
    { decision: 'Overlap check', chose: 'Scan reservations', gaveUp: 'Speed for hotels with very many bookings (index by room).' },
    { decision: 'Fee timing', chose: 'Computed at cancellation', gaveUp: 'Charging a deposit at booking.' },
  ],
  hints: ['When do two stays clash? Draw them on a line.', 'Should day 5 departure block a day 5 arrival?', 'Half-open ranges, a reservation that knows if it overlaps, policies and rates outside the hotel logic.'],
  rubric: [
    { dimension: 'Overlap logic', weak: 'Per-day loops with off-by-one errors.', solid: 'Interval check.', strong: 'Half-open intervals with turnover cases tested.' },
    { dimension: 'Lifecycle', weak: 'Booleans.', solid: 'Status.', strong: 'Status with allowed transitions enforced.' },
    { dimension: 'Policies', weak: 'Hard-coded.', solid: 'Constants.', strong: 'Strategy for fees, rate card for prices.' },
    { dimension: 'Errors', weak: 'Crashes.', solid: 'Messages.', strong: 'Refusals vs invalid input distinguished.' },
  ],
  requirementChanges: [
    { change: 'Weekend nights cost 20% more.', impact: 'Price depends on each night, not just the type.', response: 'RateCard.price(type, night) summed over the stay; Reservation stores the total, not one nightly rate.' },
    { change: 'Non-refundable rate plan at 15% off.', impact: 'Cancellation policy depends on the plan chosen.', response: 'Reservation carries its plan; the plan supplies both the discount and its CancellationPolicy.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Stays [2,6) and [6,8) on one room: clash?', options: ['Yes', 'No'], answer: 1, why: '2 < 8 but 6 < 6 is false.' },
    { competency: 'applicative', prompt: 'Add a 50% fee for cancellations on the arrival day. What changes?', answer: 'A new CancellationPolicy (or an extra branch in a new policy class) returning half the total when day == from; Hotel is unchanged.', why: 'Strategy keeps rules swappable.' },
  ],
};
