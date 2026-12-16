// Planted bug: the finder does not restart the run at a taken seat, so a "group" can straddle an already-held seat.
// Movie Ticket Booking (lld-12), v2: requirement change "Group bookings must sit together in one row."
// A SeatFinder searches for N adjacent free seats in one row, then the normal all-or-nothing hold runs.
// Seats are held for a few minutes, then confirmed into a booking or released by expiry.

const HOLD_MINUTES = 10;

class SeatHold {
  constructor(id, user, showId, seatIds, expiresAt) {
    this.id = id;
    this.user = user;
    this.showId = showId;
    this.seatIds = seatIds;
    this.expiresAt = expiresAt;
    this.confirmed = false;
  }
  live(at) {
    return !this.confirmed && at < this.expiresAt;
  }
}

class Seat {
  constructor(id, tier) {
    this.id = id;
    this.tier = tier;
    this.bookedBy = null;
    this.hold = null;
  }
  isFree(at) {
    return this.bookedBy === null && (this.hold === null || !this.hold.live(at));
  }
}

class Show {
  constructor(id, rows, cols, premiumRows) {
    this.id = id;
    this.seats = new Map();
    for (let r = 0; r < rows; r++)
      for (let c = 1; c <= cols; c++) {
        const seatId = `${String.fromCharCode(65 + r)}${c}`;
        this.seats.set(seatId, new Seat(seatId, r >= rows - premiumRows ? 'premium' : 'regular'));
      }
  }
  seat(id) {
    const s = this.seats.get(id);
    if (s === undefined) throw new Error(`Unknown seat ${id} in show ${this.id}`);
    return s;
  }
}

class SeatFinder {
  find(show, count, at) {
    const rows = new Map();
    for (const s of show.seats.values()) {
      const row = s.id[0];
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row).push(s);
    }
    for (const seats of rows.values()) {
      let run = [];
      for (const s of seats) {
        if (s.isFree(at)) run = [...run, s];
        if (run.length === count) return run.map((x) => x.id);
      }
    }
    return null;
  }
}

class TierPricing {
  price(seat) {
    return seat.tier === 'premium' ? 250 : 150;
  }
}

class Booking {
  constructor(id, user, showId, seatIds, amount) {
    this.id = id;
    this.user = user;
    this.showId = showId;
    this.seatIds = seatIds;
    this.amount = amount;
    this.cancelled = false;
  }
}

class BookingService {
  constructor(pricing) {
    this.pricing = pricing;
    this.finder = new SeatFinder();
    this.shows = new Map();
    this.holds = new Map();
    this.bookings = new Map();
    this.holdSeq = 1;
    this.bookingSeq = 1;
  }

  addShow(s) {
    this.shows.set(s.id, s);
  }
  hold(user, showId, seatIds, at) {
    if (seatIds.length === 0) throw new Error('Choose at least one seat');
    const show = this.show(showId);
    const seats = seatIds.map((id) => show.seat(id));
    // All seats or none: check every seat before holding any.
    const taken = seats.find((s) => !s.isFree(at));
    if (taken !== undefined) return `refused: ${taken.id} not available`;
    const hold = new SeatHold(`H${this.holdSeq++}`, user, showId, seatIds, at + HOLD_MINUTES);
    for (const s of seats) s.hold = hold;
    this.holds.set(hold.id, hold);
    const total = seats.reduce((sum, s) => sum + this.pricing.price(s), 0);
    return `${hold.id} held ${seatIds.join(',')} for ${user} until ${hold.expiresAt}, total ${total}`;
  }
  group(user, showId, count, at) {
    if (!Number.isInteger(count) || count < 1) throw new Error('Group size must be at least one');
    const seatIds = this.finder.find(this.show(showId), count, at);
    if (seatIds === null) return `refused: no ${count} seats together`;
    return this.hold(user, showId, seatIds, at);
  }
  confirm(user, holdId, at) {
    const hold = this.holds.get(holdId);
    if (hold === undefined) throw new Error(`Unknown hold ${holdId}`);
    if (hold.user !== user) throw new Error(`Hold ${holdId} belongs to another user`);
    if (!hold.live(at)) return `refused: hold ${holdId} expired`;
    const show = this.show(hold.showId);
    const seats = hold.seatIds.map((id) => show.seat(id));
    hold.confirmed = true;
    for (const s of seats) s.bookedBy = user;
    const amount = seats.reduce((sum, s) => sum + this.pricing.price(s), 0);
    const booking = new Booking(`B${this.bookingSeq++}`, user, show.id, hold.seatIds, amount);
    this.bookings.set(booking.id, booking);
    return `${booking.id} confirmed ${hold.seatIds.join(',')} for ${user}, paid ${amount}`;
  }
  cancel(bookingId) {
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
    return `${bookingId} cancelled, refund ${b.amount}`;
  }
  available(showId, at) {
    const show = this.show(showId);
    const free = [...show.seats.values()].filter((s) => s.isFree(at)).length;
    return `free ${free} of ${show.seats.size}`;
  }
  show(id) {
    const s = this.shows.get(id);
    if (s === undefined) throw new Error(`Unknown show ${id}`);
    return s;
  }
}

function simulate(script) {
  const svc = new BookingService(new TierPricing());
  return script.map((o) => {
    switch (o.op) {
      case 'show':
        svc.addShow(new Show(o.id, o.rows, o.cols, o.premiumRows));
        return `show ${o.id}`;
      case 'hold':
        return svc.hold(o.user, o.show, o.seats, o.at);
      case 'group':
        return svc.group(o.user, o.show, o.count, o.at);
      case 'confirm':
        return svc.confirm(o.user, o.hold, o.at);
      case 'cancel':
        return svc.cancel(o.booking);
      case 'available':
        return svc.available(o.show, o.at);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
