import { lldCredit, t, type LldProblem } from '../types.js';

export type RideOp =
  | { readonly op: 'driver'; readonly id: string; readonly x: number; readonly y: number; readonly vehicle: string }
  | { readonly op: 'surge'; readonly percent: number }
  | { readonly op: 'request'; readonly rider: string; readonly x: number; readonly y: number; readonly toX: number; readonly toY: number; readonly vehicle: string }
  | { readonly op: 'start'; readonly trip: string }
  | { readonly op: 'complete'; readonly trip: string }
  | { readonly op: 'cancel'; readonly trip: string; readonly by: string }
  | { readonly op: 'rate'; readonly trip: string; readonly stars: number };

class Point {
  constructor(readonly x: number, readonly y: number) {}
  /** City blocks: Manhattan distance in km. */
  distance(o: Point): number {
    return Math.abs(this.x - o.x) + Math.abs(this.y - o.y);
  }
  toString(): string {
    return `(${String(this.x)},${String(this.y)})`;
  }
}

class Driver {
  available = true;
  private readonly ratings: number[] = [];
  constructor(readonly id: string, public at: Point, readonly vehicle: string) {}
  rate(stars: number): string {
    this.ratings.push(stars);
    const avg = this.ratings.reduce((s, r) => s + r, 0) / this.ratings.length;
    return `${this.id} rated ${String(stars)} (average ${avg.toFixed(1)} from ${String(this.ratings.length)})`;
  }
}

type TripState = 'accepted' | 'started' | 'completed' | 'cancelled';

class Trip {
  state: TripState = 'accepted';
  rated = false;
  readonly declined = new Set<string>();
  constructor(readonly id: string, readonly rider: string, readonly pickup: Point, readonly drop: Point, readonly vehicle: string, readonly fare: number, public driver: Driver) {}
  decline(driverId: string): void {
    this.declined.add(driverId);
  }
}

/** Picks a driver for a pickup. */
interface MatchingStrategy {
  match(pickup: Point, vehicle: string, drivers: ReadonlyArray<Driver>, exclude: ReadonlySet<string>): Driver | null;
}

class NearestDriver implements MatchingStrategy {
  match(pickup: Point, vehicle: string, drivers: ReadonlyArray<Driver>, exclude: ReadonlySet<string>): Driver | null {
    const candidates = drivers.filter((d) => d.available && d.vehicle === vehicle && !exclude.has(d.id));
    candidates.sort((a, b) => a.at.distance(pickup) - b.at.distance(pickup) || a.id.localeCompare(b.id));
    return candidates[0] ?? null;
  }
}

/** Prices a trip. */
interface FareStrategy {
  quote(vehicle: string, km: number, surgePercent: number): number;
}

class DistanceFare implements FareStrategy {
  private readonly rates = new Map<string, { base: number; perKm: number }>([
    ['bike', { base: 20, perKm: 8 }],
    ['car', { base: 50, perKm: 15 }],
  ]);
  quote(vehicle: string, km: number, surgePercent: number): number {
    const r = this.rates.get(vehicle);
    if (r === undefined) throw new Error(`Unknown vehicle ${vehicle}`);
    return Math.round(((r.base + r.perKm * km) * surgePercent) / 100);
  }
}

class RideService {
  private readonly drivers: Driver[] = [];
  private readonly trips: Trip[] = [];
  surgePercent = 100;
  readonly cancellationFee = 20;
  constructor(private readonly matcher: MatchingStrategy, private readonly pricing: FareStrategy) {}

  addDriver(id: string, at: Point, vehicle: string): string {
    if (this.drivers.some((d) => d.id === id)) throw new Error(`Duplicate driver ${id}`);
    this.pricing.quote(vehicle, 0, 100);
    this.drivers.push(new Driver(id, at, vehicle));
    return `${id}: ${vehicle} at ${at.toString()}`;
  }

  request(rider: string, pickup: Point, drop: Point, vehicle: string): string {
    const km = pickup.distance(drop);
    const fare = this.pricing.quote(vehicle, km, this.surgePercent);
    const driver = this.matcher.match(pickup, vehicle, this.drivers, new Set());
    if (driver === null) return `refused: no available ${vehicle}`;
    driver.available = false;
    const trip = new Trip(`T${String(this.trips.length + 1)}`, rider, pickup, drop, vehicle, fare, driver);
    this.trips.push(trip);
    return `${trip.id}: ${rider} → ${driver.id} (${String(driver.at.distance(pickup))} km away), ${String(km)} km trip, fare ${String(fare)}`;
  }

  start(id: string): string {
    const trip = this.trip(id);
    if (trip.state !== 'accepted') return `refused: ${id} is ${trip.state}`;
    trip.state = 'started';
    trip.driver.at = trip.pickup;
    return `${id} started`;
  }

  complete(id: string): string {
    const trip = this.trip(id);
    if (trip.state === 'accepted') return `refused: ${id} has not started`;
    if (trip.state !== 'started') return `refused: ${id} is ${trip.state}`;
    trip.state = 'completed';
    trip.driver.at = trip.drop;
    trip.driver.available = true;
    return `${id} completed; ${trip.rider} pays ${String(trip.fare)}; ${trip.driver.id} now at ${trip.drop.toString()}`;
  }

  cancel(id: string, by: string): string {
    const trip = this.trip(id);
    if (by !== trip.rider && by !== trip.driver.id) throw new Error(`${by} is not on ${id}`);
    if (trip.state === 'started') return `refused: ${id} already started`;
    if (trip.state !== 'accepted') return `refused: ${id} is ${trip.state}`;
    trip.driver.available = true;
    if (by === trip.rider) {
      trip.state = 'cancelled';
      return `${id} cancelled by ${by}; fee ${String(this.cancellationFee)}`;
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
    return `${id}: ${by} cancelled; reassigned to ${next.id} (${String(next.at.distance(trip.pickup))} km away)`;
  }

  rate(id: string, stars: number): string {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error('Stars must be 1 to 5');
    const trip = this.trip(id);
    if (trip.state !== 'completed') return `refused: ${id} is not completed`;
    if (trip.rated) return `refused: ${id} was already rated`;
    trip.rated = true;
    return trip.driver.rate(stars);
  }

  private trip(id: string): Trip {
    const trip = this.trips.find((x) => x.id === id);
    if (trip === undefined) throw new Error(`Unknown trip ${id}`);
    return trip;
  }
}

function simulate(ops: ReadonlyArray<RideOp>): string[] {
  const service = new RideService(new NearestDriver(), new DistanceFare());
  return ops.map((o) => {
    switch (o.op) {
      case 'driver':
        return service.addDriver(o.id, new Point(o.x, o.y), o.vehicle);
      case 'surge':
        if (!Number.isInteger(o.percent) || o.percent < 100 || o.percent > 300) throw new Error('Surge must be 100 to 300 percent');
        service.surgePercent = o.percent;
        return `surge ${String(o.percent)}%`;
      case 'request':
        return service.request(o.rider, new Point(o.x, o.y), new Point(o.toX, o.toY), o.vehicle);
      case 'start':
        return service.start(o.trip);
      case 'complete':
        return service.complete(o.trip);
      case 'cancel':
        return service.cancel(o.trip, o.by);
      case 'rate':
        return service.rate(o.trip, o.stars);
    }
  });
}

const source = { number: 23, title: 'Ride Booking', level: 'Intermediate', origin: 'owner-brief' } as const;
const driver = (id: string, x: number, y: number, vehicle: string): RideOp => ({ op: 'driver', id, x, y, vehicle });
const request = (rider: string, x: number, y: number, toX: number, toY: number, vehicle: string): RideOp => ({ op: 'request', rider, x, y, toX, toY, vehicle });

export const l23: LldProblem<ReadonlyArray<RideOp>, string[]> = {
  id: 'lld-23',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD ride sharing', url: 'https://www.techinterview.org/post/3233465615/lld-ride-sharing/' },
    { label: 'awesome-low-level-design — ride-sharing service', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/ride-sharing-service.md' },
  ]),
  statement:
    'Design the core of a ride-booking app on a grid city: drivers register with a vehicle type and location; a rider requests a ride and gets the nearest free driver of that type and a fare quoted up front (with surge); the trip moves through accepted → started → completed, can be cancelled before it starts (a fee if the rider cancels, a re-match if the driver does), and the rider rates the driver once.',
  functional: [
    'Register drivers with vehicle type and location.',
    'Match the nearest available driver of the requested type.',
    'Quote a fare from vehicle rates, distance and surge.',
    'Trip life cycle: accepted, started, completed, cancelled.',
    'Rider cancellation fee; driver cancellation re-matches another driver.',
    'One rating per completed trip; keep the driver’s average.',
  ],
  nonFunctional: ['Matching and pricing rules are replaceable.', 'A driver is never on two trips.', 'Fares are whole rupees, quoted once and kept.'],
  clarifying: [
    { question: 'Distance model?', assumption: 'Grid city: Manhattan distance in km.' },
    { question: 'Tie between two equally near drivers?', assumption: 'Lower id wins (deterministic).' },
    { question: 'Does surge change after booking?', assumption: 'No; the quote is fixed at request time.' },
    { question: 'Can a driver who cancelled be matched again to the same trip?', assumption: 'No.' },
  ],
  entities: [
    { name: 'RideService', responsibility: 'Facade: drivers, requests, trip transitions, ratings.' },
    { name: 'Driver', responsibility: 'Location, vehicle, availability and ratings.' },
    { name: 'Trip', responsibility: 'Rider, route, fare, driver, state and drivers who declined.' },
    { name: 'Point', responsibility: 'A grid position and its distance to another.' },
    { name: 'MatchingStrategy', responsibility: 'Picks a driver for a pickup.' },
    { name: 'NearestDriver', responsibility: 'Nearest available driver of the type, ties by id.' },
    { name: 'FareStrategy', responsibility: 'Quotes a fare.' },
    { name: 'DistanceFare', responsibility: 'Base + per-km per vehicle, times surge.' },
  ],
  relationships: [
    { from: 'RideService', to: 'Driver', kind: 'composition', multiplicity: '1 → 0..*', why: 'Registered drivers.' },
    { from: 'RideService', to: 'Trip', kind: 'composition', multiplicity: '1 → 0..*', why: 'All trips, past and current.' },
    { from: 'RideService', to: 'MatchingStrategy', kind: 'association', multiplicity: '1 → 1', why: 'How drivers are chosen.' },
    { from: 'RideService', to: 'FareStrategy', kind: 'association', multiplicity: '1 → 1', why: 'How fares are quoted.' },
    { from: 'Trip', to: 'Driver', kind: 'association', multiplicity: '1 → 1 (may change before start)', why: 'The assigned driver.' },
    { from: 'Trip', to: 'Point', kind: 'composition', multiplicity: '1 → 2', why: 'Pickup and drop.' },
    { from: 'NearestDriver', to: 'MatchingStrategy', kind: 'realization', multiplicity: '', why: 'One matching rule.' },
    { from: 'DistanceFare', to: 'FareStrategy', kind: 'realization', multiplicity: '', why: 'One pricing rule.' },
  ],
  model: {
    types: [
      t('svc', 'RideService', 'class', ['addDriver:rides', 'request:rides', 'start:rides', 'complete:rides', 'cancel:rides', 'rate:rides', '-trip:rides'], [['drivers', 'drv'], ['trips', 'trip'], ['matcher', 'match'], ['pricing', 'fare']]),
      t('drv', 'Driver', 'class', ['rate:rating'], [['at', 'pt']]),
      t('trip', 'Trip', 'class', ['decline:matching'], [['pickup', 'pt'], ['drop', 'pt'], ['driver', 'drv']]),
      t('pt', 'Point', 'class', ['distance:geometry', 'toString:geometry']),
      t('match', 'MatchingStrategy', 'interface', ['match:matching']),
      t('near', 'NearestDriver', 'class', ['match:matching'], [], ['match']),
      t('fare', 'FareStrategy', 'interface', ['quote:pricing']),
      t('dist', 'DistanceFare', 'class', ['quote:pricing'], [], ['fare']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'MatchingStrategy and FareStrategy', why: 'Matching (nearest, best-rated, batched) and pricing (distance, time, flat) change independently of the trip flow.' },
    { name: 'State machine', where: 'Trip.state with guarded transitions', why: 'Each action is legal only in certain states; the guards make illegal moves explicit refusals.' },
    { name: 'Facade', where: 'RideService', why: 'Apps call one service; drivers, trips and strategies stay internal.' },
  ],
  simulate,
  code: [
    { src: 'return Math.abs(this.x - o.x) + Math.abs(this.y - o.y);', what: 'Manhattan distance.', why: 'Grid streets; exact integers.', how: 'Used for both matching and fares.' },
    { src: 'candidates.sort((a, b) => a.at.distance(pickup) - b.at.distance(pickup) || a.id.localeCompare(b.id));', what: 'Nearest first, ties by id.', why: 'Deterministic matching.', how: 'Excluded drivers are filtered before sorting.' },
    { src: 'return Math.round(((r.base + r.perKm * km) * surgePercent) / 100);', what: 'Fare with surge as an integer percentage.', why: 'No floating multipliers in money.', how: 'Rounded once to whole rupees.' },
    { src: '// A driver cancelling is not the rider\'s fault: find someone else, never the same driver again.', what: 'Driver cancellation re-matches.', why: 'The rider still needs a ride and should pay no fee.', how: 'declined holds every driver who dropped this trip.' },
    { src: 'if (trip.rated) return `refused: ${id} was already rated`;', what: 'One rating per trip.', why: 'Prevents rating inflation or abuse.', how: 'A flag on the trip.' },
  ],
  sample: [driver('d1', 0, 0, 'car'), request('ana', 1, 1, 4, 5, 'car')],
  cases: [
    {
      name: 'match, ride, rate, surge',
      kind: 'example',
      input: [driver('d1', 0, 0, 'car'), driver('d2', 5, 5, 'car'), driver('d3', 1, 0, 'bike'), request('ana', 1, 1, 4, 5, 'car'), { op: 'start', trip: 'T1' }, { op: 'complete', trip: 'T1' }, { op: 'rate', trip: 'T1', stars: 5 }, { op: 'surge', percent: 150 }, request('bo', 4, 4, 4, 6, 'car')],
      expected: [
        'd1: car at (0,0)',
        'd2: car at (5,5)',
        'd3: bike at (1,0)',
        'T1: ana → d1 (2 km away), 7 km trip, fare 155',
        'T1 started',
        'T1 completed; ana pays 155; d1 now at (4,5)',
        'd1 rated 5 (average 5.0 from 1)',
        'surge 150%',
        'T2: bo → d1 (1 km away), 2 km trip, fare 120',
      ],
      why: 'd1 is 2 km from (1,1), d2 is 8; fare 50 + 15×7 = 155. After the trip d1 is at (4,5), 1 km from bo; (50 + 30) × 1.5 = 120.',
    },
    {
      name: 'tie by id, driver cancel re-matches, rider cancel pays fee',
      kind: 'edge',
      input: [driver('d1', 0, 0, 'car'), driver('d2', 2, 0, 'car'), request('ana', 1, 0, 1, 3, 'car'), { op: 'cancel', trip: 'T1', by: 'd1' }, request('bo', 0, 1, 0, 2, 'car'), { op: 'cancel', trip: 'T1', by: 'ana' }, request('cy', 3, 0, 3, 1, 'car')],
      expected: [
        'd1: car at (0,0)',
        'd2: car at (2,0)',
        'T1: ana → d1 (1 km away), 3 km trip, fare 95',
        'T1: d1 cancelled; reassigned to d2 (1 km away)',
        'T2: bo → d1 (1 km away), 1 km trip, fare 65',
        'T1 cancelled by ana; fee 20',
        'T3: cy → d2 (1 km away), 1 km trip, fare 65',
      ],
      why: 'd1 and d2 are both 1 km from ana; d1 wins the tie. When d1 cancels, d2 takes T1 and d1 is free for bo. Cancelling T1 frees d2 for cy.',
    },
    {
      name: 'wrong vehicle, illegal transitions',
      kind: 'failure',
      input: [driver('d1', 0, 0, 'bike'), request('ana', 0, 0, 1, 1, 'car'), request('ana', 0, 0, 1, 1, 'bike'), { op: 'complete', trip: 'T1' }, { op: 'rate', trip: 'T1', stars: 4 }, { op: 'start', trip: 'T1' }, { op: 'cancel', trip: 'T1', by: 'ana' }, request('bo', 0, 0, 0, 1, 'bike')],
      expected: [
        'd1: bike at (0,0)',
        'refused: no available car',
        'T1: ana → d1 (0 km away), 2 km trip, fare 36',
        'refused: T1 has not started',
        'refused: T1 is not completed',
        'T1 started',
        'refused: T1 already started',
        'refused: no available bike',
      ],
      why: 'A refused request creates no trip, so the next one is T1. The only bike is busy on T1.',
    },
  ],
  invalid: [
    { name: 'unknown vehicle', input: [driver('d1', 0, 0, 'boat')], error: 'Unknown vehicle', why: 'No rate card for it.' },
    { name: 'six stars', input: [driver('d1', 0, 0, 'car'), request('ana', 0, 0, 0, 1, 'car'), { op: 'start', trip: 'T1' }, { op: 'complete', trip: 'T1' }, { op: 'rate', trip: 'T1', stars: 6 }], error: 'Stars must be 1 to 5', why: 'Out of range.' },
    { name: 'stranger cancels', input: [driver('d1', 0, 0, 'car'), request('ana', 0, 0, 0, 1, 'car'), { op: 'cancel', trip: 'T1', by: 'zed' }], error: 'not on T1', why: 'Only the rider or driver may cancel.' },
  ],
  edgeCases: ['A driver cancels and no other driver of that type is free (trip cancelled, no fee).', 'Pickup equals drop (0 km trip pays the base).', 'Two drivers at the same distance.', 'Rider requests a second ride while the first is active.'],
  extensions: ['Pool rides: several riders share one trip along a route.', 'Driver acceptance with timeout before falling back to the next driver.', 'Surge computed from demand/supply per area.', 'Real road distances from a routing service.'],
  alternatives: [
    { name: 'Broadcast the request to all nearby drivers; first to accept wins', tradeoff: 'Faster acceptance; less control over fairness and harder to test.' },
    { name: 'Fare computed at the end from actual distance', tradeoff: 'Accurate; but riders dislike unknown prices.' },
  ],
  tradeoffs: [
    { decision: 'Matching', chose: 'Nearest by straight grid distance', gaveUp: 'ETA-aware matching.' },
    { decision: 'Quote', chose: 'Fixed at request', gaveUp: 'Charging for detours.' },
  ],
  hints: [
    'Which things change independently: how a driver is chosen, how a price is set, how a trip moves?',
    'Draw the trip states. Which actions are allowed in each?',
    'Two strategies (matching, fare), a Trip with a guarded state, drivers marked busy on match, and a declined set for re-matching.',
  ],
  rubric: [
    { dimension: 'Matching', weak: 'First driver in a list.', solid: 'Nearest of type.', strong: 'Strategy with deterministic ties and exclusions.' },
    { dimension: 'Life cycle', weak: 'No states.', solid: 'States without guards.', strong: 'Guarded transitions with clear refusals.' },
    { dimension: 'Cancellation', weak: 'Ignored.', solid: 'Rider cancel only.', strong: 'Rider fee vs driver re-match.' },
    { dimension: 'Pricing', weak: 'Inline maths.', solid: 'Function.', strong: 'Strategy with integer surge.' },
  ],
  requirementChanges: [
    { change: 'Match the highest-rated driver within 3 km.', impact: 'New matching rule.', response: 'A RatedWithinRadius strategy; RideService untouched.' },
    { change: 'Add autos with base 30 and 11 per km.', impact: 'New vehicle type.', response: 'One rate-card entry in DistanceFare.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Car, 4 km trip, surge 120%. Fare?', options: ['132', '110', '126'], answer: 0, why: '(50 + 60) × 1.2 = 132.' },
    { competency: 'applicative', prompt: 'A driver cancels and is immediately re-matched to the same trip. What is missing?', answer: 'An exclusion of drivers who declined this trip when re-matching.', why: 'The nearest driver is still the one who cancelled.' },
  ],
};
