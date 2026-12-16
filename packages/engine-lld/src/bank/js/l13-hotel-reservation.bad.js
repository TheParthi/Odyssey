// Planted bug: the overlap check treats stays as closed ranges, so a guest arriving on another's departure day is refused.
// Stays are half-open day ranges [from, to); a reservation moves booked -> checked-in -> checked-out, or is cancelled.

class RateCard {
  constructor() {
    this.nightly = { single: 100, double: 150, suite: 300 };
  }
  parse(type) {
    if (type !== 'single' && type !== 'double' && type !== 'suite') throw new Error(`Unknown room type ${type}`);
    return type;
  }
  rate(type) {
    return this.nightly[type];
  }
}

class Room {
  constructor(no, type) {
    this.no = no;
    this.type = type;
  }
}

class Reservation {
  constructor(id, guest, room, from, to, nightly) {
    this.id = id;
    this.guest = guest;
    this.room = room;
    this.from = from;
    this.to = to;
    this.nightly = nightly;
    this.status = 'booked';
  }
  nights() {
    return this.to - this.from;
  }
  overlaps(from, to) {
    return this.status !== 'cancelled' && this.status !== 'checked-out' && this.from <= to && from <= this.to;
  }
}

class TwoDayPolicy {
  fee(r, day) {
    return r.from - day >= 2 ? 0 : r.nightly;
  }
}

class Hotel {
  constructor(rates, policy) {
    this.rates = rates;
    this.policy = policy;
    this.rooms = [];
    this.reservations = new Map();
    this.seq = 1;
  }

  addRoom(no, type) {
    if (this.rooms.some((r) => r.no === no)) throw new Error(`Room ${no} already exists`);
    this.rooms.push(new Room(no, this.rates.parse(type)));
    return `room ${no}`;
  }
  freeRooms(type, from, to) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from) throw new Error('Stay must be at least one night');
    const busy = [...this.reservations.values()];
    return this.rooms.filter((room) => room.type === type && !busy.some((r) => r.room === room && r.overlaps(from, to)));
  }
  reserve(guest, typeName, from, to) {
    const type = this.rates.parse(typeName);
    const room = this.freeRooms(type, from, to)[0];
    if (room === undefined) return `refused: no ${type} free for days ${from}–${to}`;
    const r = new Reservation(`R${this.seq++}`, guest, room, from, to, this.rates.rate(type));
    this.reservations.set(r.id, r);
    return `${r.id}: room ${room.no} (${type}) days ${from}–${to}, ${r.nights()} nights, ${r.nights() * r.nightly}`;
  }
  available(typeName, from, to) {
    return `${this.freeRooms(this.rates.parse(typeName), from, to).length} free`;
  }
  cancel(id, day) {
    const r = this.get(id);
    if (r.status !== 'booked') return `refused: ${id} is ${r.status}`;
    r.status = 'cancelled';
    return `${id} cancelled, fee ${this.policy.fee(r, day)}`;
  }
  checkIn(id, day) {
    const r = this.get(id);
    if (r.status !== 'booked') return `refused: ${id} is ${r.status}`;
    if (day !== r.from) return `refused: ${id} starts on day ${r.from}`;
    r.status = 'checked-in';
    return `${id} checked in`;
  }
  checkOut(id) {
    const r = this.get(id);
    if (r.status !== 'checked-in') return `refused: ${id} is ${r.status}`;
    r.status = 'checked-out';
    return `${id} checked out, total ${r.nights() * r.nightly}`;
  }
  get(id) {
    const r = this.reservations.get(id);
    if (r === undefined) throw new Error(`Unknown reservation ${id}`);
    return r;
  }
}

function simulate(script) {
  const hotel = new Hotel(new RateCard(), new TwoDayPolicy());
  return script.map((o) => {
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
