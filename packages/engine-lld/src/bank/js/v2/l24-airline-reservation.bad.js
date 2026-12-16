// Planted bug: the gold members' part of the queue is taken from the whole waitlist, so a gold passenger waiting for another cabin is promoted into this one.
// Airline Reservation (lld-24), v2: requirement change "Gold members jump the waitlist."
// The cabin queue is ordered by tier, then by time of joining, inside promote().
// Seat assignment and refunds are strategies; a freed seat goes to the first passenger waiting for that cabin.

class Seat {
  constructor(code, row, cabin, window) {
    this.code = code;
    this.row = row;
    this.cabin = cabin;
    this.window = window;
    this.holder = null;
  }
  isFree() {
    return this.holder === null;
  }
}

class Booking {
  constructor(id, passenger, flight, cabin) {
    this.id = id;
    this.passenger = passenger;
    this.flight = flight;
    this.cabin = cabin;
    this.status = 'confirmed';
    this.paid = 0;
    this.seat = null;
    this.gold = false;
  }
  confirm(seat) {
    seat.holder = this;
    this.seat = seat;
    this.status = 'confirmed';
    this.paid = this.flight.fare(seat.cabin);
  }
}

class Flight {
  constructor(id, route, rows, business, width, economyFare) {
    this.id = id;
    this.route = route;
    this.economyFare = economyFare;
    this.seats = [];
    this.waitlist = [];
    if (!Number.isInteger(width) || width < 2 || width > 6) throw new Error('Width must be 2 to 6 seats');
    if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(business) || business < 0 || business > rows) throw new Error('Rows and business rows do not fit');
    const letters = 'ABCDEF'.slice(0, width);
    for (let r = 1; r <= rows; r += 1) {
      for (const [i, l] of [...letters].entries()) this.seats.push(new Seat(`${r}${l}`, r, r <= business ? 'business' : 'economy', i === 0 || i === width - 1));
    }
  }
  fare(cabin) {
    return cabin === 'business' ? this.economyFare * 3 : this.economyFare;
  }
  seat(code) {
    const s = this.seats.find((x) => x.code === code);
    if (s === undefined) throw new Error(`No seat ${code} on ${this.id}`);
    return s;
  }
}

/** Chooses a free seat in a cabin when the passenger did not pick one. */
class WindowFirst {
  pick(flight, cabin) {
    const free = flight.seats.filter((s) => s.cabin === cabin && s.isFree());
    return free.find((s) => s.window) ?? free[0] ?? null;
  }
}

/** How much of the paid amount is returned on cancellation. */
class TieredRefund {
  percent(daysBefore) {
    if (daysBefore >= 7) return 100;
    return daysBefore >= 1 ? 50 : 0;
  }
}

class ReservationSystem {
  constructor(assignment, refunds) {
    this.assignment = assignment;
    this.refunds = refunds;
    this.flights = new Map();
    this.bookings = [];
  }

  addFlight(f) {
    if (this.flights.has(f.id)) throw new Error(`Duplicate flight ${f.id}`);
    this.flights.set(f.id, f);
    const biz = f.seats.filter((s) => s.cabin === 'business').length;
    return `${f.id} ${f.route}: ${f.seats.length} seats (${biz} business), economy ${f.fare('economy')}, business ${f.fare('business')}`;
  }

  book(passenger, flightId, seatCode, cabin, tier) {
    const f = this.flight(flightId);
    if (tier !== undefined && tier !== 'gold' && tier !== 'standard') throw new Error(`Unknown tier ${tier}`);
    if ((seatCode === undefined) === (cabin === undefined)) throw new Error('Give either a seat or a cabin');
    const chosen = seatCode === undefined ? null : f.seat(seatCode);
    const existing = this.bookings.find((b) => b.flight === f && b.passenger === passenger && b.status !== 'cancelled');
    if (existing !== undefined) return `refused: ${passenger} is already booked on ${f.id} (${existing.id})`;
    if (chosen !== null && !chosen.isFree()) return `refused: seat ${chosen.code} on ${f.id} is taken`;
    const wanted = chosen?.cabin ?? cabin ?? 'economy';
    const booking = new Booking(`B${this.bookings.length + 1}`, passenger, f, wanted);
    booking.gold = tier === 'gold';
    this.bookings.push(booking);
    const seat = chosen ?? this.assignment.pick(f, wanted);
    if (seat === null) {
      // Full cabin: join the queue; nothing is charged until a seat is confirmed.
      booking.status = 'waitlisted';
      f.waitlist.push(booking);
      return `${booking.id}: ${passenger} waitlisted on ${f.id} ${wanted} (position ${this.queue(f, wanted).indexOf(booking) + 1})`;
    }
    booking.confirm(seat);
    return `${booking.id}: ${passenger} on ${f.id} seat ${seat.code} (${wanted}, ${booking.paid})`;
  }

  change(id, code) {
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
    const head = extra > 0 ? `${id}: seat ${from} → ${code} (upgrade from ${was}, paid ${extra})` : `${id}: seat ${from} → ${code}`;
    return [head, ...note].join(' | ');
  }

  cancel(id, daysBefore) {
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
    return [`${id} cancelled; refund ${refund} (${pct}%)`, ...note].join(' | ');
  }

  manifest(flightId) {
    const f = this.flight(flightId);
    const taken = f.seats.filter((s) => s.holder !== null);
    const list = taken.map((s) => `${s.code} ${s.holder?.passenger ?? ''} ${s.holder?.id ?? ''}`).join(', ');
    const queue = f.waitlist.length === 0 ? '' : `; waitlist ${f.waitlist.map((b) => `${b.passenger} ${b.id}`).join(', ')}`;
    return `${f.id}: ${list === '' ? 'empty' : list}; ${taken.length} of ${f.seats.length} seats taken${queue}`;
  }

  /** A seat freed in a cabin goes to the first passenger waiting for that cabin. */
  promote(f, cabin) {
    const next = this.queue(f, cabin)[0];
    if (next === undefined) return [];
    const seat = this.assignment.pick(f, cabin);
    if (seat === null) return [];
    f.waitlist.splice(f.waitlist.indexOf(next), 1);
    next.confirm(seat);
    return [`${next.id}: ${next.passenger} confirmed in seat ${seat.code}`];
  }
  /** The cabin's waitlist in promotion order: gold members first, then by time of joining. */
  queue(f, cabin) {
    const waiting = f.waitlist.filter((b) => b.cabin === cabin);
    return [...f.waitlist.filter((b) => b.gold), ...waiting.filter((b) => !b.gold)];
  }
  flight(id) {
    const f = this.flights.get(id);
    if (f === undefined) throw new Error(`Unknown flight ${id}`);
    return f;
  }
  booking(id) {
    const b = this.bookings.find((x) => x.id === id);
    if (b === undefined) throw new Error(`Unknown booking ${id}`);
    return b;
  }
}

function simulate(script) {
  const system = new ReservationSystem(new WindowFirst(), new TieredRefund());
  return script.map((o) => {
    switch (o.op) {
      case 'flight':
        if (!Number.isInteger(o.fare) || o.fare < 1) throw new Error('Fare must be a positive whole number');
        return system.addFlight(new Flight(o.id, o.route, o.rows, o.business, o.width, o.fare));
      case 'book':
        return system.book(o.passenger, o.flight, o.seat, o.cabin, o.tier);
      case 'change':
        return system.change(o.booking, o.seat);
      case 'cancel':
        return system.cancel(o.booking, o.daysBefore);
      case 'manifest':
        return system.manifest(o.flight);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
