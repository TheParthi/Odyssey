// Planted bug: the EV decorator takes the first hour off every car, not only electric ones.
// Parking Ticket (lld-02), v2: requirement change "Electric cars get the first hour free."
// A decorator around the fee policy subtracts the first hour for EV tickets; HourlyFee is untouched.
// Times are minutes since opening. Every started hour is charged, with a minimum of one hour.

class Ticket {
  constructor(id, plate, type, inAt, ev) {
    this.closed = false;
    this.ev = ev;
    this.id = id;
    this.plate = plate;
    this.type = type;
    this.inAt = inAt;
  }
}

class HourlyFee {
  constructor() {
    this.perHour = { car: 20, bike: 10, truck: 50 };
  }
  fee(ticket, outAt) {
    const hours = Math.max(1, Math.ceil((outAt - ticket.inAt) / 60));
    return hours * this.perHour[ticket.type];
  }
  lostFee() {
    return 200;
  }
}

class EvFirstHourFree {
  constructor(inner) {
    this.inner = inner;
  }
  fee(ticket, outAt) {
    const full = this.inner.fee(ticket, outAt);
    if (ticket.type !== 'car') return full;
    return Math.max(0, full - this.inner.perHour[ticket.type]);
  }
  lostFee() {
    return this.inner.lostFee();
  }
}

class SpaceCounter {
  constructor(car, bike, truck) {
    this.free = { car, bike, truck };
  }
  take(type) {
    if (this.free[type] === 0) return false;
    this.free[type] -= 1;
    return true;
  }
  release(type) {
    this.free[type] += 1;
  }
}

class TicketOffice {
  constructor(spaces, pricing) {
    this.tickets = new Map();
    this.next = 1;
    this.spaces = spaces;
    this.pricing = pricing;
  }

  enter(plate, type, at, ev) {
    if (ev === true && type !== 'car') throw new Error(`Only cars can be electric, not a ${type}`);
    if (!this.spaces.take(type)) return `refused: no ${type} space`;
    const ticket = new Ticket(`T${this.next++}`, plate, type, at, ev === true);
    this.tickets.set(ticket.id, ticket);
    return `ticket ${ticket.id} for ${plate} (${type})`;
  }

  exit(id, at) {
    const ticket = this.tickets.get(id);
    if (ticket === undefined) throw new Error(`Unknown ticket ${id}`);
    if (ticket.closed) throw new Error(`Ticket ${id} already closed`);
    if (at < ticket.inAt) throw new Error(`Exit time is before entry for ${id}`);
    return this.close(ticket, this.pricing.fee(ticket, at));
  }

  lost(plate) {
    const ticket = [...this.tickets.values()].find((x) => x.plate === plate && !x.closed);
    if (ticket === undefined) throw new Error(`No open ticket for ${plate}`);
    return `lost ticket for ${plate}: ${this.close(ticket, this.pricing.lostFee())}`;
  }

  close(ticket, amount) {
    ticket.closed = true;
    this.spaces.release(ticket.type);
    return `${ticket.id} paid ${amount}`;
  }
}

function simulate(script) {
  let office = null;
  const need = () => {
    if (office === null) throw new Error('The car park is not open yet');
    return office;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'open':
        office = new TicketOffice(new SpaceCounter(o.car, o.bike, o.truck), new EvFirstHourFree(new HourlyFee()));
        return 'open';
      case 'enter':
        return need().enter(o.plate, o.type, o.at, o.ev);
      case 'exit':
        return need().exit(o.ticket, o.at);
      case 'lost':
        return need().lost(o.plate);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
