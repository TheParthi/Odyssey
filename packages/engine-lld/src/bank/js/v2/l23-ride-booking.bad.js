// Planted bug: the rated strategy forgets the 3 km radius, so a far-away highly rated driver is sent.
// Ride Booking (lld-23), v2: requirement change "Match the highest-rated driver within 3 km."
// A RatedWithinRadius matching strategy; RideService and the trip life cycle are untouched.
// Matching and pricing are strategies; a trip moves accepted -> started -> completed, or cancelled.

class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
  /** City blocks: Manhattan distance in km. */
  distance(o) {
    return Math.abs(this.x - o.x) + Math.abs(this.y - o.y);
  }
  toString() {
    return `(${this.x},${this.y})`;
  }
}

class Driver {
  constructor(id, at, vehicle) {
    this.id = id;
    this.at = at;
    this.vehicle = vehicle;
    this.available = true;
    this.ratings = [];
  }
  rate(stars) {
    this.ratings.push(stars);
    const avg = this.ratings.reduce((s, r) => s + r, 0) / this.ratings.length;
    return `${this.id} rated ${stars} (average ${avg.toFixed(1)} from ${this.ratings.length})`;
  }
}

class Trip {
  constructor(id, rider, pickup, drop, vehicle, fare, driver) {
    this.id = id;
    this.rider = rider;
    this.pickup = pickup;
    this.drop = drop;
    this.vehicle = vehicle;
    this.fare = fare;
    this.driver = driver;
    this.state = 'accepted';
    this.rated = false;
    this.declined = new Set();
  }
  decline(driverId) {
    this.declined.add(driverId);
  }
}

class NearestDriver {
  match(pickup, vehicle, drivers, exclude) {
    const candidates = drivers.filter((d) => d.available && d.vehicle === vehicle && !exclude.has(d.id));
    candidates.sort((a, b) => a.at.distance(pickup) - b.at.distance(pickup) || a.id.localeCompare(b.id));
    return candidates[0] ?? null;
  }
}

/** Highest average rating among free drivers within 3 km (unrated counts as 0); ties nearest, then id. */
class RatedWithinRadius {
  match(pickup, vehicle, drivers, exclude) {
    const avg = (d) => (d.ratings.length === 0 ? 0 : d.ratings.reduce((s, r) => s + r, 0) / d.ratings.length);
    const candidates = drivers.filter((d) => d.available && d.vehicle === vehicle && !exclude.has(d.id) );
    candidates.sort((a, b) => avg(b) - avg(a) || a.at.distance(pickup) - b.at.distance(pickup) || a.id.localeCompare(b.id));
    return candidates[0] ?? null;
  }
}

class DistanceFare {
  constructor() {
    this.rates = new Map([
      ['bike', { base: 20, perKm: 8 }],
      ['car', { base: 50, perKm: 15 }],
    ]);
  }
  quote(vehicle, km, surgePercent) {
    const r = this.rates.get(vehicle);
    if (r === undefined) throw new Error(`Unknown vehicle ${vehicle}`);
    return Math.round(((r.base + r.perKm * km) * surgePercent) / 100);
  }
}

class RideService {
  constructor(matcher, pricing) {
    this.matcher = matcher;
    this.pricing = pricing;
    this.drivers = [];
    this.trips = [];
    this.surgePercent = 100;
    this.cancellationFee = 20;
  }

  addDriver(id, at, vehicle) {
    if (this.drivers.some((d) => d.id === id)) throw new Error(`Duplicate driver ${id}`);
    this.pricing.quote(vehicle, 0, 100);
    this.drivers.push(new Driver(id, at, vehicle));
    return `${id}: ${vehicle} at ${at.toString()}`;
  }

  request(rider, pickup, drop, vehicle) {
    const km = pickup.distance(drop);
    const fare = this.pricing.quote(vehicle, km, this.surgePercent);
    const driver = this.matcher.match(pickup, vehicle, this.drivers, new Set());
    if (driver === null) return `refused: no available ${vehicle}`;
    driver.available = false;
    const trip = new Trip(`T${this.trips.length + 1}`, rider, pickup, drop, vehicle, fare, driver);
    this.trips.push(trip);
    return `${trip.id}: ${rider} → ${driver.id} (${driver.at.distance(pickup)} km away), ${km} km trip, fare ${fare}`;
  }

  start(id) {
    const trip = this.trip(id);
    if (trip.state !== 'accepted') return `refused: ${id} is ${trip.state}`;
    trip.state = 'started';
    trip.driver.at = trip.pickup;
    return `${id} started`;
  }

  complete(id) {
    const trip = this.trip(id);
    if (trip.state === 'accepted') return `refused: ${id} has not started`;
    if (trip.state !== 'started') return `refused: ${id} is ${trip.state}`;
    trip.state = 'completed';
    trip.driver.at = trip.drop;
    trip.driver.available = true;
    return `${id} completed; ${trip.rider} pays ${trip.fare}; ${trip.driver.id} now at ${trip.drop.toString()}`;
  }

  cancel(id, by) {
    const trip = this.trip(id);
    if (by !== trip.rider && by !== trip.driver.id) throw new Error(`${by} is not on ${id}`);
    if (trip.state === 'started') return `refused: ${id} already started`;
    if (trip.state !== 'accepted') return `refused: ${id} is ${trip.state}`;
    trip.driver.available = true;
    if (by === trip.rider) {
      trip.state = 'cancelled';
      return `${id} cancelled by ${by}; fee ${this.cancellationFee}`;
    }
    // A driver cancelling is not the rider's fault: find someone else, never the same driver again.
    trip.decline(by);
    const next = this.matcher.match(trip.pickup, trip.vehicle, this.drivers, trip.declined);
    if (next === null) {
      trip.state = 'cancelled';
      return `${id}: ${by} cancelled; no other ${trip.vehicle}, trip cancelled`;
    }
    next.available = false;
    trip.driver = next;
    return `${id}: ${by} cancelled; reassigned to ${next.id} (${next.at.distance(trip.pickup)} km away)`;
  }

  rate(id, stars) {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error('Stars must be 1 to 5');
    const trip = this.trip(id);
    if (trip.state !== 'completed') return `refused: ${id} is not completed`;
    if (trip.rated) return `refused: ${id} was already rated`;
    trip.rated = true;
    return trip.driver.rate(stars);
  }

  trip(id) {
    const trip = this.trips.find((x) => x.id === id);
    if (trip === undefined) throw new Error(`Unknown trip ${id}`);
    return trip;
  }
}

function simulate(script) {
  const service = new RideService(new NearestDriver(), new DistanceFare());
  return script.map((o) => {
    switch (o.op) {
      case 'driver':
        return service.addDriver(o.id, new Point(o.x, o.y), o.vehicle);
      case 'surge':
        if (!Number.isInteger(o.percent) || o.percent < 100 || o.percent > 300) throw new Error('Surge must be 100 to 300 percent');
        service.surgePercent = o.percent;
        return `surge ${o.percent}%`;
      case 'request':
        return service.request(o.rider, new Point(o.x, o.y), new Point(o.toX, o.toY), o.vehicle);
      case 'matching':
        if (o.rule !== 'nearest' && o.rule !== 'rated') throw new Error(`Unknown matching rule ${o.rule}`);
        service.matcher = o.rule === 'rated' ? new RatedWithinRadius() : new NearestDriver();
        return `matching: ${o.rule === 'rated' ? 'highest rated within 3 km' : 'nearest'}`;
      case 'start':
        return service.start(o.trip);
      case 'complete':
        return service.complete(o.trip);
      case 'cancel':
        return service.cancel(o.trip, o.by);
      case 'rate':
        return service.rate(o.trip, o.stars);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
