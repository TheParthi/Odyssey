// Planted bug: the discount starts after 7 days instead of at 7, so an exactly one-week rental pays full price.
// Car Rental System (lld-18), v2: requirement change "10% discount for rentals of 7 days or more, applied to everything."
// A LongRentalDiscount decorator wraps the whole chain; no existing quote class changes.
// Add-ons are decorators: each wraps a price quote and adds its own charge.

const DAILY = { economy: 40, suv: 70, luxury: 150 };

function carType(s) {
  if (s !== 'economy' && s !== 'suv' && s !== 'luxury') throw new Error(`Unknown car type ${s}`);
  return s;
}

class DailyRate {
  constructor(type) {
    this.type = type;
  }
  cost(days) {
    return DAILY[this.type] * days;
  }
  parts(days) {
    return [`${this.type} ${this.cost(days)}`];
  }
}

/** Decorator: an add-on wraps another quote and adds its own charge. */
class AddOn {
  constructor(inner) {
    this.inner = inner;
  }
  cost(days) {
    return this.inner.cost(days) + this.extra(days);
  }
  parts(days) {
    return [...this.inner.parts(days), `${this.label} ${this.extra(days)}`];
  }
}

class Insurance extends AddOn {
  constructor(inner) {
    super(inner);
    this.label = 'insurance';
  }
  extra(days) {
    return 20 * days;
  }
}

class Gps extends AddOn {
  constructor(inner) {
    super(inner);
    this.label = 'gps';
  }
  extra(days) {
    return 5 * days;
  }
}

class ChildSeat extends AddOn {
  constructor(inner) {
    super(inner);
    this.label = 'childseat';
  }
  extra() {
    return 10;
  }
}

/** Decorator around the whole chain: 10% off everything when the rental is 7 days or more. */
class LongRentalDiscount {
  constructor(inner) {
    this.inner = inner;
  }
  off(days) {
    return days > 7 ? Math.round(this.inner.cost(days) * 0.1) : 0;
  }
  cost(days) {
    return this.inner.cost(days) - this.off(days);
  }
  parts(days) {
    const off = this.off(days);
    return off === 0 ? this.inner.parts(days) : [...this.inner.parts(days), `discount -${off}`];
  }
}

const ADDONS = {
  insurance: (q) => new Insurance(q),
  gps: (q) => new Gps(q),
  childseat: (q) => new ChildSeat(q),
};

class Car {
  constructor(plate, type) {
    this.plate = plate;
    this.type = type;
    this.inMaintenance = false;
  }
}

class Reservation {
  constructor(id, car, from, to, quote) {
    this.id = id;
    this.car = car;
    this.from = from;
    this.to = to;
    this.quote = quote;
    this.status = 'reserved';
  }
  days() {
    return this.to - this.from;
  }
  blocks(from, to) {
    return this.status !== 'returned' && this.from < to && from < this.to;
  }
}

class RentalService {
  constructor() {
    this.cars = [];
    this.reservations = new Map();
    this.seq = 1;
  }
  addCar(plate, type) {
    if (this.cars.some((c) => c.plate === plate)) throw new Error(`Car ${plate} already exists`);
    this.cars.push(new Car(plate, carType(type)));
    return `car ${plate}`;
  }
  reserve(customer, typeName, from, to, addons) {
    const type = carType(typeName);
    if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from) throw new Error('A rental is at least one day');
    let quote = new DailyRate(type);
    for (const a of addons) {
      const wrap = ADDONS[a];
      if (wrap === undefined) throw new Error(`Unknown add-on ${a}`);
      quote = wrap(quote);
    }
    quote = new LongRentalDiscount(quote);
    const busy = [...this.reservations.values()];
    const car = this.cars.find((c) => c.type === type && !c.inMaintenance && !busy.some((r) => r.car === c && r.blocks(from, to)));
    if (car === undefined) return `refused: no ${type} free for days ${from}–${to}`;
    const r = new Reservation(`K${this.seq++}`, car, from, to, quote);
    this.reservations.set(r.id, r);
    const days = r.days();
    return `${r.id} for ${customer}: ${car.plate} (${type}) days ${from}–${to}, ${quote.cost(days)} [${quote.parts(days).join(' + ')}]`;
  }
  pickup(id) {
    const r = this.get(id);
    if (r.status !== 'reserved') return `refused: ${id} is ${r.status}`;
    r.status = 'picked-up';
    return `${id} picked up ${r.car.plate}`;
  }
  giveBack(id, day) {
    const r = this.get(id);
    if (r.status !== 'picked-up') return `refused: ${id} is ${r.status}`;
    r.status = 'returned';
    const base = r.quote.cost(r.days());
    const late = Math.max(0, day - r.to);
    // Late days cost one and a half times the car's daily rate.
    const fee = late * DAILY[r.car.type] * 1.5;
    return late === 0 ? `${id} returned on time, total ${base}` : `${id} returned ${late} days late, total ${base + fee}`;
  }
  maintenance(plate) {
    const car = this.cars.find((c) => c.plate === plate);
    if (car === undefined) throw new Error(`Unknown car ${plate}`);
    car.inMaintenance = true;
    return `${plate} in maintenance`;
  }
  get(id) {
    const r = this.reservations.get(id);
    if (r === undefined) throw new Error(`Unknown reservation ${id}`);
    return r;
  }
}

function simulate(script) {
  const svc = new RentalService();
  return script.map((o) => {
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
