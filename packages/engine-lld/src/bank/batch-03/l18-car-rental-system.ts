import { lldCredit, t, type LldProblem } from '../types.js';

type CarType = 'economy' | 'suv' | 'luxury';

export type RentalOp =
  | { readonly op: 'car'; readonly plate: string; readonly type: string }
  | { readonly op: 'reserve'; readonly customer: string; readonly type: string; readonly from: number; readonly to: number; readonly addons: ReadonlyArray<string> }
  | { readonly op: 'pickup'; readonly res: string }
  | { readonly op: 'return'; readonly res: string; readonly day: number }
  | { readonly op: 'maintenance'; readonly plate: string };

const DAILY: Readonly<Record<CarType, number>> = { economy: 40, suv: 70, luxury: 150 };

function carType(s: string): CarType {
  if (s !== 'economy' && s !== 'suv' && s !== 'luxury') throw new Error(`Unknown car type ${s}`);
  return s;
}

/** A price that can be wrapped by add-ons. */
interface PriceQuote {
  cost(days: number): number;
  parts(days: number): string[];
}

class DailyRate implements PriceQuote {
  constructor(private readonly type: CarType) {}
  cost(days: number): number {
    return DAILY[this.type] * days;
  }
  parts(days: number): string[] {
    return [`${this.type} ${String(this.cost(days))}`];
  }
}

/** Decorator: an add-on wraps another quote and adds its own charge. */
abstract class AddOn implements PriceQuote {
  constructor(protected readonly inner: PriceQuote) {}
  protected abstract readonly label: string;
  protected abstract extra(days: number): number;
  cost(days: number): number {
    return this.inner.cost(days) + this.extra(days);
  }
  parts(days: number): string[] {
    return [...this.inner.parts(days), `${this.label} ${String(this.extra(days))}`];
  }
}
class Insurance extends AddOn {
  protected readonly label = 'insurance';
  protected extra(days: number): number {
    return 20 * days;
  }
}
class Gps extends AddOn {
  protected readonly label = 'gps';
  protected extra(days: number): number {
    return 5 * days;
  }
}
class ChildSeat extends AddOn {
  protected readonly label = 'childseat';
  protected extra(): number {
    return 10;
  }
}

const ADDONS: Readonly<Record<string, (q: PriceQuote) => PriceQuote>> = {
  insurance: (q) => new Insurance(q),
  gps: (q) => new Gps(q),
  childseat: (q) => new ChildSeat(q),
};

class Car {
  inMaintenance = false;
  constructor(readonly plate: string, readonly type: CarType) {}
}

type Status = 'reserved' | 'picked-up' | 'returned';

class Reservation {
  status: Status = 'reserved';
  constructor(readonly id: string, readonly car: Car, readonly from: number, readonly to: number, readonly quote: PriceQuote) {}
  days(): number {
    return this.to - this.from;
  }
  blocks(from: number, to: number): boolean {
    return this.status !== 'returned' && this.from < to && from < this.to;
  }
}

class RentalService {
  private readonly cars: Car[] = [];
  private readonly reservations = new Map<string, Reservation>();
  private seq = 1;

  addCar(plate: string, type: string): string {
    if (this.cars.some((c) => c.plate === plate)) throw new Error(`Car ${plate} already exists`);
    this.cars.push(new Car(plate, carType(type)));
    return `car ${plate}`;
  }
  reserve(customer: string, typeName: string, from: number, to: number, addons: ReadonlyArray<string>): string {
    const type = carType(typeName);
    if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from) throw new Error('A rental is at least one day');
    let quote: PriceQuote = new DailyRate(type);
    for (const a of addons) {
      const wrap = ADDONS[a];
      if (wrap === undefined) throw new Error(`Unknown add-on ${a}`);
      quote = wrap(quote);
    }
    const busy = [...this.reservations.values()];
    const car = this.cars.find((c) => c.type === type && !c.inMaintenance && !busy.some((r) => r.car === c && r.blocks(from, to)));
    if (car === undefined) return `refused: no ${type} free for days ${String(from)}–${String(to)}`;
    const r = new Reservation(`K${String(this.seq++)}`, car, from, to, quote);
    this.reservations.set(r.id, r);
    const days = r.days();
    return `${r.id} for ${customer}: ${car.plate} (${type}) days ${String(from)}–${String(to)}, ${String(quote.cost(days))} [${quote.parts(days).join(' + ')}]`;
  }
  pickup(id: string): string {
    const r = this.get(id);
    if (r.status !== 'reserved') return `refused: ${id} is ${r.status}`;
    r.status = 'picked-up';
    return `${id} picked up ${r.car.plate}`;
  }
  giveBack(id: string, day: number): string {
    const r = this.get(id);
    if (r.status !== 'picked-up') return `refused: ${id} is ${r.status}`;
    r.status = 'returned';
    const base = r.quote.cost(r.days());
    const late = Math.max(0, day - r.to);
    // Late days cost one and a half times the car's daily rate.
    const fee = late * DAILY[r.car.type] * 1.5;
    return late === 0 ? `${id} returned on time, total ${String(base)}` : `${id} returned ${String(late)} days late, total ${String(base + fee)}`;
  }
  maintenance(plate: string): string {
    const car = this.cars.find((c) => c.plate === plate);
    if (car === undefined) throw new Error(`Unknown car ${plate}`);
    car.inMaintenance = true;
    return `${plate} in maintenance`;
  }
  private get(id: string): Reservation {
    const r = this.reservations.get(id);
    if (r === undefined) throw new Error(`Unknown reservation ${id}`);
    return r;
  }
}

function simulate(ops: ReadonlyArray<RentalOp>): string[] {
  const svc = new RentalService();
  return ops.map((o) => {
    switch (o.op) {
      case 'car':
        return svc.addCar(o.plate, o.type);
      case 'reserve':
        return svc.reserve(o.customer, o.type, o.from, o.to, o.addons);
      case 'pickup':
        return svc.pickup(o.res);
      case 'return':
        return svc.giveBack(o.res, o.day);
      case 'maintenance':
        return svc.maintenance(o.plate);
    }
  });
}

const source = { number: 18, title: 'Car Rental System', level: 'Intermediate', origin: 'owner-brief' } as const;
const fleet: ReadonlyArray<RentalOp> = [
  { op: 'car', plate: 'E1', type: 'economy' },
  { op: 'car', plate: 'E2', type: 'economy' },
  { op: 'car', plate: 'S1', type: 'suv' },
];
const fleetOut = ['car E1', 'car E2', 'car S1'];
const anaK1: RentalOp = { op: 'reserve', customer: 'ana', type: 'economy', from: 1, to: 4, addons: ['insurance', 'gps'] };
const anaK1Out = 'K1 for ana: E1 (economy) days 1–4, 195 [economy 120 + insurance 60 + gps 15]';

export const l18: LldProblem<ReadonlyArray<RentalOp>, string[]> = {
  id: 'lld-18',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Car Rental System', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/car-rental-system.md' },
    { label: 'Grokking OOD (tssovi) — Design a car rental system', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-a-car-rental-system.md' },
  ]),
  statement:
    'Design a car rental service: customers reserve a car type for a range of days, optionally adding insurance, GPS or a child seat; the system assigns a specific car that is free and not in maintenance, prices the rental with its add-ons, and on return charges late days at one and a half times the daily rate.',
  functional: ['Add cars of a type; mark a car in maintenance.', 'Reserve a type for days [from, to) with add-ons; assign a free car.', 'Pick up and return; charge late days.', 'Itemised price: base plus each add-on.'],
  nonFunctional: ['A car is never rented twice for the same day.', 'New add-ons without changing pricing code.'],
  clarifying: [
    { question: 'Rates?', assumption: 'Economy 40, SUV 70, luxury 150 per day.' },
    { question: 'Add-ons?', assumption: 'Insurance 20/day, GPS 5/day, child seat 10 once.' },
    { question: 'Late return?', assumption: '1.5 × the daily car rate per late day; add-ons not charged for late days.' },
  ],
  entities: [
    { name: 'RentalService', responsibility: 'Fleet, reservations and the rental lifecycle.' },
    { name: 'Car', responsibility: 'Plate, type, maintenance flag.' },
    { name: 'Reservation', responsibility: 'Car, days, quote and status; knows if it blocks a range.' },
    { name: 'PriceQuote', responsibility: 'Cost and itemised parts for a number of days.' },
    { name: 'DailyRate', responsibility: 'The base rate for a car type.' },
    { name: 'AddOn', responsibility: 'Wraps a quote and adds a charge.' },
    { name: 'Insurance', responsibility: 'Per-day insurance charge.' },
    { name: 'Gps', responsibility: 'Per-day GPS charge.' },
    { name: 'ChildSeat', responsibility: 'One-off child seat charge.' },
  ],
  relationships: [
    { from: 'RentalService', to: 'Car', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'The fleet of rentable cars.' },
    { from: 'RentalService', to: 'Reservation', kind: 'composition', multiplicity: '1 → 0..*', why: 'Reservations are created by the service.' },
    { from: 'Reservation', to: 'Car', kind: 'association', multiplicity: '0..* → 1', why: 'Each reservation is for one car.' },
    { from: 'Reservation', to: 'PriceQuote', kind: 'association', multiplicity: '1 → 1', why: 'The price agreed at booking.' },
    { from: 'DailyRate', to: 'PriceQuote', kind: 'realization', multiplicity: '', why: 'The innermost quote.' },
    { from: 'AddOn', to: 'PriceQuote', kind: 'realization', multiplicity: '', why: 'An add-on is itself a quote.' },
    { from: 'AddOn', to: 'PriceQuote', kind: 'composition', multiplicity: '1 → 1 (inner)', why: 'It wraps exactly one quote.' },
    { from: 'Insurance', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
    { from: 'Gps', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
    { from: 'ChildSeat', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
  ],
  model: {
    types: [
      t('svc', 'RentalService', 'class', ['addCar:rental', 'reserve:rental', 'pickup:rental', 'giveBack:rental', 'maintenance:rental'], [['cars', 'car'], ['reservations', 'res']]),
      t('car', 'Car', 'class', ['inMaintenance:fleet']),
      t('res', 'Reservation', 'class', ['days:rental', 'blocks:rental'], [['car', 'car'], ['quote', 'quote']]),
      t('quote', 'PriceQuote', 'interface', ['cost:pricing', 'parts:pricing']),
      t('daily', 'DailyRate', 'class', ['cost:pricing', 'parts:pricing'], [], ['quote']),
      t('addon', 'AddOn', 'abstract', ['cost:pricing', 'parts:pricing', '-extra:pricing'], [['inner', 'quote']], ['quote']),
      t('ins', 'Insurance', 'class', ['-extra:pricing'], [], ['addon']),
      t('gps', 'Gps', 'class', ['-extra:pricing'], [], ['addon']),
      t('seat', 'ChildSeat', 'class', ['-extra:pricing'], [], ['addon']),
    ],
  },
  patterns: [
    { name: 'Decorator', where: 'AddOn wrapping PriceQuote', why: 'Any combination of add-ons is built by wrapping, without a class for every combination; each layer adds its charge and its line.' },
    { name: 'Factory map', where: 'ADDONS', why: 'Turns add-on names into wrappers, and rejects unknown names in one place.' },
  ],
  simulate,
  code: [
    { src: 'abstract class AddOn implements PriceQuote {', what: 'An add-on is a quote that wraps another quote.', why: 'Wrapping composes any set of add-ons.', how: 'cost = inner cost + own extra; parts append its own line.' },
    { src: 'return this.inner.cost(days) + this.extra(days);', what: 'Each layer adds to what it wraps.', why: 'Order does not matter for sums, and every layer stays tiny.', how: 'Recursion ends at DailyRate.' },
    { src: 'quote = wrap(quote);', what: 'Building the decorated price at booking.', why: 'Add-ons are chosen per reservation.', how: 'Starts with the base rate, wraps once per add-on.' },
    { src: 'const car = this.cars.find((c) => c.type === type && !c.inMaintenance && !busy.some((r) => r.car === c && r.blocks(from, to)));', what: 'First car of the type that is in service and free for every day.', why: 'Prevents double rental and renting broken cars.', how: 'Half-open ranges, like hotel stays.' },
    { src: '// Late days cost one and a half times the car\'s daily rate.', what: 'The late-fee rule.', why: 'Late returns may break the next customer’s reservation.', how: 'Add-ons are not charged for late days.' },
  ],
  sample: [...fleet, anaK1],
  cases: [
    { name: 'add-ons and on-time return', kind: 'example', input: [...fleet, anaK1, { op: 'pickup', res: 'K1' }, { op: 'return', res: 'K1', day: 4 }], expected: [...fleetOut, anaK1Out, 'K1 picked up E1', 'K1 returned on time, total 195'], why: 'Itemised decorator pricing.' },
    { name: 'late return and a one-off add-on', kind: 'edge', input: [...fleet, anaK1, { op: 'pickup', res: 'K1' }, { op: 'return', res: 'K1', day: 6 }, { op: 'reserve', customer: 'raj', type: 'suv', from: 2, to: 3, addons: ['childseat'] }], expected: [...fleetOut, anaK1Out, 'K1 picked up E1', 'K1 returned 2 days late, total 315', 'K2 for raj: S1 (suv) days 2–3, 80 [suv 70 + childseat 10]'], why: '2 late days × 60; the child seat is charged once.' },
    { name: 'no free car and lifecycle refusals', kind: 'failure', input: [...fleet, { op: 'maintenance', plate: 'S1' }, { op: 'reserve', customer: 'raj', type: 'suv', from: 1, to: 2, addons: [] }, anaK1, { op: 'reserve', customer: 'bo', type: 'economy', from: 2, to: 3, addons: [] }, { op: 'reserve', customer: 'cy', type: 'economy', from: 2, to: 5, addons: [] }, { op: 'return', res: 'K1', day: 4 }, { op: 'pickup', res: 'K1' }, { op: 'pickup', res: 'K1' }], expected: [...fleetOut, 'S1 in maintenance', 'refused: no suv free for days 1–2', anaK1Out, 'K2 for bo: E2 (economy) days 2–3, 40 [economy 40]', 'refused: no economy free for days 2–5', 'refused: K1 is reserved', 'K1 picked up E1', 'refused: K1 is picked-up'], why: 'Maintenance and overlaps remove cars; actions follow the lifecycle.' },
  ],
  invalid: [
    { name: 'unknown add-on', input: [...fleet, { op: 'reserve', customer: 'a', type: 'economy', from: 1, to: 2, addons: ['jetpack'] }], error: 'Unknown add-on', why: 'Add-ons come from the catalogue.' },
    { name: 'zero-day rental', input: [...fleet, { op: 'reserve', customer: 'a', type: 'economy', from: 2, to: 2, addons: [] }], error: 'at least one day', why: 'A rental lasts at least a day.' },
    { name: 'unknown car type', input: [{ op: 'car', plate: 'X', type: 'tank' }], error: 'Unknown car type', why: 'Types have rates.' },
  ],
  edgeCases: ['Returning exactly on the due day.', 'The same add-on twice (charged twice — consider refusing).', 'All cars of a type in maintenance.', 'A reservation that starts the day another ends.'],
  extensions: ['Branches with pick-up and drop-off at different locations (one-way fee).', 'Mileage limits with per-km charges.', 'Loyalty discounts as another decorator.'],
  alternatives: [
    { name: 'Boolean flags for each add-on with an if per flag', tradeoff: 'Obvious; every new add-on edits the pricing method.' },
    { name: 'A list of add-on line items summed by the service', tradeoff: 'Flat and simple; equally extensible here — the decorator pays off when add-ons modify each other (e.g. percentage discounts).' },
  ],
  tradeoffs: [
    { decision: 'Pricing', chose: 'Decorator chain', gaveUp: 'The plainness of a list of line items.' },
    { decision: 'Car assignment', chose: 'At booking', gaveUp: 'Assigning at pick-up for flexibility.' },
  ],
  hints: ['How many classes would you need if every combination of add-ons were its own class?', 'Can an add-on be “a price that contains another price”?', 'Base DailyRate, AddOn wrappers adding their charge, a factory map from names; overlap check per car; late fee on return.'],
  rubric: [
    { dimension: 'Pricing design', weak: 'If-chains.', solid: 'Line items.', strong: 'Decorator or line items with a clear reason for the choice.' },
    { dimension: 'Availability', weak: 'Ignores dates.', solid: 'Overlap check.', strong: 'Overlap plus maintenance, half-open ranges.' },
    { dimension: 'Lifecycle', weak: 'None.', solid: 'Status field.', strong: 'Enforced transitions with refusals.' },
    { dimension: 'Clarity of bill', weak: 'Total only.', solid: 'Some detail.', strong: 'Itemised parts generated by the same objects that compute the cost.' },
  ],
  requirementChanges: [
    { change: '10% discount for rentals of 7 days or more, applied to everything.', impact: 'A charge that depends on the total so far.', response: 'A LongRentalDiscount decorator wrapping the whole chain: cost = inner × 0.9 when days ≥ 7.' },
    { change: 'Cars belong to branches; one-way rentals cost extra.', impact: 'Availability per branch and a drop-off fee.', response: 'Car gains a branch; reserve filters by pick-up branch; a OneWayFee add-on when drop-off differs.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'SUV for 2 days with insurance and GPS. Total?', options: ['190', '140', '165'], answer: 0, why: '140 + 40 + 10 = 190.' },
    { competency: 'conceptual', prompt: 'What does the Decorator buy over one class per combination?', answer: 'With n add-ons there are 2^n combinations; wrapping builds any combination from n small classes.', why: 'Composition over a class explosion.' },
  ],
};
