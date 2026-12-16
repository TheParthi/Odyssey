// Planted bug: the dispatcher ignores direction, so a car heading away from the call gets no penalty.
// Cars follow SCAN; hall calls go to the cheapest car chosen by a dispatcher.

class Elevator {
  constructor(id) {
    this.id = id;
    this.floor = 0;
    this.direction = 'idle';
    this.inService = true;
    this.stops = new Set();
  }

  heading() {
    if (this.stops.size === 0) return 'idle';
    const above = [...this.stops].some((s) => s > this.floor);
    const below = [...this.stops].some((s) => s < this.floor);
    if (this.direction === 'up' && above) return 'up';
    if (this.direction === 'down' && below) return 'down';
    const nearest = [...this.stops].sort((a, b) => Math.abs(a - this.floor) - Math.abs(b - this.floor) || a - b)[0] ?? this.floor;
    return nearest > this.floor ? 'up' : 'down';
  }

  tick() {
    this.direction = this.heading();
    if (this.direction === 'idle') return null;
    this.floor += this.direction === 'up' ? 1 : -1;
    if (!this.stops.delete(this.floor)) return null;
    if (this.stops.size === 0) this.direction = 'idle';
    return this.floor;
  }
}

class NearestCarDispatcher {
  pick(cars, floor, floors) {
    let best = null;
    let bestCost = Infinity;
    for (const car of cars) {
      if (!car.inService) continue;
      const h = car.heading();
      const towards = h === 'idle' || (h === 'up' && floor >= car.floor) || (h === 'down' && floor <= car.floor);
      const cost = Math.abs(floor - car.floor);
      if (cost < bestCost) {
        best = car;
        bestCost = cost;
      }
    }
    return best;
  }
}

class Building {
  constructor(floors, count, dispatcher) {
    this.floors = floors;
    this.dispatcher = dispatcher;
    this.time = 0;
    this.cars = Array.from({ length: count }, (_, i) => new Elevator(`E${i + 1}`));
  }
  call(floor) {
    this.check(floor);
    const car = this.dispatcher.pick(this.cars, floor, this.floors);
    if (car === null) return 'refused: no elevator available';
    if (car.floor === floor && car.stops.size === 0) return `call ${floor} → ${car.id} (already there)`;
    car.stops.add(floor);
    return `call ${floor} → ${car.id}`;
  }
  go(id, floor) {
    this.check(floor);
    const car = this.car(id);
    if (!car.inService) return `refused: ${id} is out of service`;
    if (car.floor !== floor) car.stops.add(floor);
    return `${id} button ${floor}`;
  }
  outage(id) {
    const car = this.car(id);
    car.inService = false;
    const moved = [...car.stops];
    car.stops.clear();
    car.direction = 'idle';
    const moves = moved.map((f) => {
      const result = this.call(f);
      return result.startsWith('refused') ? `${f} unassigned` : `${f} → ${result.split('→ ')[1] ?? ''}`;
    });
    return `${id} out of service; ${moves.length === 0 ? 'no stops' : `stops ${moves.join(', ')}`}`;
  }
  step(times) {
    if (!Number.isInteger(times) || times < 1) throw new Error('Steps must be a positive whole number');
    const events = [];
    for (let i = 0; i < times; i++) {
      this.time += 1;
      for (const car of this.cars) {
        const opened = car.tick();
        if (opened !== null) events.push(`t${this.time}: ${car.id} opens at ${opened}`);
      }
    }
    const status = this.cars.map((c) => `${c.id}@${c.floor} ${c.inService ? c.direction : 'out'}`).join(', ');
    return `${events.length === 0 ? 'no stops' : events.join('; ')} | ${status}`;
  }
  check(floor) {
    if (!Number.isInteger(floor) || floor < 0 || floor >= this.floors) throw new Error(`Floor ${floor} is outside 0..${this.floors - 1}`);
  }
  car(id) {
    const c = this.cars.find((x) => x.id === id);
    if (c === undefined) throw new Error(`Unknown elevator ${id}`);
    return c;
  }
}

function simulate(script) {
  let b = null;
  const need = () => {
    if (b === null) throw new Error('Create the building first');
    return b;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'building':
        b = new Building(o.floors, o.cars, new NearestCarDispatcher());
        return `${o.floors} floors, ${o.cars} car(s)`;
      case 'call':
        return need().call(o.floor);
      case 'go':
        return need().go(o.car, o.floor);
      case 'outage':
        return need().outage(o.car);
      case 'step':
        return need().step(o.times);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
