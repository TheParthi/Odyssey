// Planted bug: best fit uses <= when comparing sizes, so ties pick the last fitting spot instead of the first.
// Spot sizes rank S < M < L; the spot-choosing rule is a swappable strategy.

const ORDER = ['S', 'M', 'L'];
const rank = (s) => ORDER.indexOf(s);

class Vehicle {
  constructor(plate, size) {
    this.plate = plate;
    this.size = size;
  }
}

class Spot {
  constructor(id, size) {
    this.id = id;
    this.size = size;
    this.vehicle = null;
  }
  fits(v) {
    return this.vehicle === null && rank(this.size) >= rank(v.size);
  }
}

class Level {
  constructor(number, layout) {
    this.number = number;
    this.spots = [...layout].map((ch, i) => {
      if (ch !== 'S' && ch !== 'M' && ch !== 'L') throw new Error(`Unknown spot size "${ch}"`);
      return new Spot(`L${number}-${i + 1}`, ch);
    });
  }
}

class FirstFit {
  choose(levels, v) {
    for (const level of levels) for (const s of level.spots) if (s.fits(v)) return s;
    return null;
  }
}

class BestFit {
  choose(levels, v) {
    let best = null;
    for (const level of levels)
      for (const s of level.spots) if (s.fits(v) && (best === null || rank(s.size) <= rank(best.size))) best = s;
    return best;
  }
}

class ParkingLot {
  constructor(levels) {
    this.levels = levels;
    this.parked = new Map();
    this.strategy = new BestFit();
  }
  park(v) {
    if (this.parked.has(v.plate)) throw new Error(`${v.plate} is already parked`);
    const spot = this.strategy.choose(this.levels, v);
    if (spot === null) return `refused: no spot for ${v.size}`;
    spot.vehicle = v;
    this.parked.set(v.plate, spot);
    return `${v.plate} → ${spot.id} (${spot.size})`;
  }
  leave(plate) {
    const spot = this.parked.get(plate);
    if (spot === undefined) throw new Error(`${plate} is not parked here`);
    spot.vehicle = null;
    this.parked.delete(plate);
    return `${plate} left ${spot.id}`;
  }
  board() {
    const free = ORDER.map((size) => {
      const n = this.levels.reduce((sum, l) => sum + l.spots.filter((s) => s.size === size && s.vehicle === null).length, 0);
      return `${size}:${n}`;
    });
    return `free ${free.join(' ')}`;
  }
}

function simulate(script) {
  let lot = null;
  const need = () => {
    if (lot === null) throw new Error('Build the lot first');
    return lot;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'lot':
        lot = new ParkingLot(o.levels.map((layout, i) => new Level(i + 1, layout)));
        return `lot with ${o.levels.length} level(s)`;
      case 'strategy':
        need().strategy = o.name === 'best' ? new BestFit() : new FirstFit();
        return `strategy ${o.name}`;
      case 'park':
        return need().park(new Vehicle(o.plate, o.size));
      case 'leave':
        return need().leave(o.plate);
      case 'board':
        return need().board();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
