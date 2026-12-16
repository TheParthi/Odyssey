import { lldCredit, t, type LldProblem } from '../types.js';

type Size = 'S' | 'M' | 'L';

export type LotOp =
  | { readonly op: 'lot'; readonly levels: ReadonlyArray<string> }
  | { readonly op: 'strategy'; readonly name: 'best' | 'first' }
  | { readonly op: 'park'; readonly plate: string; readonly size: Size }
  | { readonly op: 'leave'; readonly plate: string }
  | { readonly op: 'board' };

const ORDER: ReadonlyArray<Size> = ['S', 'M', 'L'];
const rank = (s: Size): number => ORDER.indexOf(s);

class Vehicle {
  constructor(readonly plate: string, readonly size: Size) {}
}

class Spot {
  vehicle: Vehicle | null = null;
  constructor(readonly id: string, readonly size: Size) {}
  /** A vehicle fits any spot at least as large as itself. */
  fits(v: Vehicle): boolean {
    return this.vehicle === null && rank(this.size) >= rank(v.size);
  }
}

class Level {
  readonly spots: Spot[];
  constructor(readonly number: number, layout: string) {
    this.spots = [...layout].map((ch, i) => {
      if (ch !== 'S' && ch !== 'M' && ch !== 'L') throw new Error(`Unknown spot size "${ch}"`);
      return new Spot(`L${String(number)}-${String(i + 1)}`, ch);
    });
  }
}

interface SpotStrategy {
  choose(levels: ReadonlyArray<Level>, v: Vehicle): Spot | null;
}

/** The first free spot that fits, scanning level by level. */
class FirstFit implements SpotStrategy {
  choose(levels: ReadonlyArray<Level>, v: Vehicle): Spot | null {
    for (const level of levels) for (const s of level.spots) if (s.fits(v)) return s;
    return null;
  }
}

/** The smallest fitting size anywhere, then the lowest level and spot: keeps big spots for big vehicles. */
class BestFit implements SpotStrategy {
  choose(levels: ReadonlyArray<Level>, v: Vehicle): Spot | null {
    let best: Spot | null = null;
    for (const level of levels)
      for (const s of level.spots) if (s.fits(v) && (best === null || rank(s.size) < rank(best.size))) best = s;
    return best;
  }
}

class ParkingLot {
  private readonly parked = new Map<string, Spot>();
  strategy: SpotStrategy = new BestFit();
  constructor(private readonly levels: ReadonlyArray<Level>) {}

  park(v: Vehicle): string {
    if (this.parked.has(v.plate)) throw new Error(`${v.plate} is already parked`);
    const spot = this.strategy.choose(this.levels, v);
    if (spot === null) return `refused: no spot for ${v.size}`;
    spot.vehicle = v;
    this.parked.set(v.plate, spot);
    return `${v.plate} → ${spot.id} (${spot.size})`;
  }
  leave(plate: string): string {
    const spot = this.parked.get(plate);
    if (spot === undefined) throw new Error(`${plate} is not parked here`);
    spot.vehicle = null;
    this.parked.delete(plate);
    return `${plate} left ${spot.id}`;
  }
  board(): string {
    const free = ORDER.map((size) => {
      const n = this.levels.reduce((sum, l) => sum + l.spots.filter((s) => s.size === size && s.vehicle === null).length, 0);
      return `${size}:${String(n)}`;
    });
    return `free ${free.join(' ')}`;
  }
}

function simulate(ops: ReadonlyArray<LotOp>): string[] {
  let lot: ParkingLot | null = null;
  const need = (): ParkingLot => {
    if (lot === null) throw new Error('Build the lot first');
    return lot;
  };
  return ops.map((o) => {
    switch (o.op) {
      case 'lot':
        lot = new ParkingLot(o.levels.map((layout, i) => new Level(i + 1, layout)));
        return `lot with ${String(o.levels.length)} level(s)`;
      case 'strategy':
        need().strategy = o.name === 'best' ? new BestFit() : new FirstFit();
        return `strategy ${o.name}`;
      case 'park':
        return need().park(new Vehicle(o.plate, o.size));
      case 'leave':
        return need().leave(o.plate);
      case 'board':
        return need().board();
    }
  });
}

const source = { number: 9, title: 'Parking Lot', level: 'Intermediate', origin: 'owner-brief' } as const;
const two: LotOp = { op: 'lot', levels: ['SML', 'SML'] };

export const l09: LldProblem<ReadonlyArray<LotOp>, string[]> = {
  id: 'lld-09',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Parking Lot', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/parking-lot.md' },
    { label: 'Grokking OOD (tssovi) — Design a parking lot', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-a-parking-lot.md' },
    { label: 'GeeksforGeeks — Parking lot system', url: 'https://www.geeksforgeeks.org/?p=1108313' },
  ]),
  statement:
    'Design a multi-level parking lot with small, medium and large spots. Motorbikes fit any spot, cars need medium or large, buses need large. On arrival the lot picks a spot by a configurable rule; on departure it frees the spot; a board shows free spots by size. (Ticketing and fees are problem 2.)',
  functional: ['Configure levels and their spot sizes.', 'Park a vehicle in a spot it fits, chosen by the current strategy.', 'Free the spot when the vehicle leaves.', 'Show free counts per size.'],
  nonFunctional: ['Assignment rule swappable at run time.', 'A vehicle occupies one spot; a spot holds one vehicle.'],
  clarifying: [
    { question: 'Can a small vehicle take a large spot?', assumption: 'Yes, if nothing smaller fits — best-fit avoids it when possible.' },
    { question: 'Which spot is chosen?', assumption: 'Best fit by default (smallest size, then lowest level); first fit as an alternative.' },
    { question: 'Buses across several spots?', assumption: 'No; one large spot per bus here.' },
  ],
  entities: [
    { name: 'ParkingLot', responsibility: 'Entry point: parks, frees, reports; tracks which plate is where.' },
    { name: 'Level', responsibility: 'Holds one floor’s spots in order.' },
    { name: 'Spot', responsibility: 'One space with a size; knows whether a vehicle fits.' },
    { name: 'Vehicle', responsibility: 'Plate and size.' },
    { name: 'SpotStrategy', responsibility: 'The rule for choosing a spot.' },
    { name: 'BestFit', responsibility: 'Smallest fitting size first.' },
    { name: 'FirstFit', responsibility: 'First fitting spot in scan order.' },
  ],
  relationships: [
    { from: 'ParkingLot', to: 'Level', kind: 'composition', multiplicity: '1 → 1..*', why: 'Levels are part of the lot.' },
    { from: 'Level', to: 'Spot', kind: 'composition', multiplicity: '1 → 1..*', why: 'Spots are part of a level.' },
    { from: 'Spot', to: 'Vehicle', kind: 'association', multiplicity: '1 → 0..1', why: 'A spot holds at most one vehicle.' },
    { from: 'ParkingLot', to: 'SpotStrategy', kind: 'association', multiplicity: '1 → 1', why: 'The lot delegates the choice.' },
    { from: 'BestFit', to: 'SpotStrategy', kind: 'realization', multiplicity: '', why: 'One choice rule.' },
    { from: 'FirstFit', to: 'SpotStrategy', kind: 'realization', multiplicity: '', why: 'Another choice rule.' },
  ],
  model: {
    types: [
      t('lot', 'ParkingLot', 'class', ['park:parking', 'leave:parking', 'board:parking'], [['levels', 'level'], ['strategy', 'strat']]),
      t('level', 'Level', 'class', ['spots:layout'], [['spots', 'spot']]),
      t('spot', 'Spot', 'class', ['fits:layout'], [['vehicle', 'veh']]),
      t('veh', 'Vehicle', 'class', ['size:identity']),
      t('strat', 'SpotStrategy', 'interface', ['choose:allocation']),
      t('best', 'BestFit', 'class', ['choose:allocation'], [], ['strat']),
      t('first', 'FirstFit', 'class', ['choose:allocation'], [], ['strat']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'SpotStrategy / BestFit / FirstFit', why: 'Operators change the allocation rule (reserve floors, EV first); the lot code stays the same.' },
    { name: 'Facade', where: 'ParkingLot', why: 'Callers park and leave without knowing about levels and spots.' },
  ],
  simulate,
  code: [
    { src: 'return this.vehicle === null && rank(this.size) >= rank(v.size);', what: 'Fit rule: free and big enough.', why: 'The spot owns the knowledge of its own size and occupancy.', how: 'Sizes are ranked S < M < L.' },
    { src: 'interface SpotStrategy {', what: 'The allocation contract.', why: 'The choice rule is the part most likely to change.', how: 'Receives the levels and the vehicle, returns a spot or null.' },
    { src: 'for (const level of levels) for (const s of level.spots) if (s.fits(v)) return s;', what: 'First fit: stop at the first spot that works.', why: 'Simple and fast; may waste large spots on bikes.', how: 'Scans level by level in order.' },
    { src: 'if (s.fits(v) && (best === null || rank(s.size) < rank(best.size))) best = s;', what: 'Best fit: keep the smallest fitting size, earliest on ties.', why: 'Leaves large spots for vehicles that need them.', how: 'Strict < keeps the earlier spot when sizes are equal.' },
    { src: "if (this.parked.has(v.plate)) throw new Error(`${v.plate} is already parked`);", what: 'One vehicle, one spot.', why: 'Duplicate entries would leak spots.', how: 'parked maps plate → spot.' },
  ],
  sample: [two, { op: 'park', plate: 'CAR1', size: 'M' }, { op: 'park', plate: 'BIKE1', size: 'S' }, { op: 'board' }],
  cases: [
    { name: 'best fit fills the right sizes', kind: 'example', input: [two, { op: 'park', plate: 'CAR1', size: 'M' }, { op: 'park', plate: 'BIKE1', size: 'S' }, { op: 'park', plate: 'BUS1', size: 'L' }, { op: 'board' }], expected: ['lot with 2 level(s)', 'CAR1 → L1-2 (M)', 'BIKE1 → L1-1 (S)', 'BUS1 → L1-3 (L)', 'free S:1 M:1 L:1'], why: 'Each vehicle gets the smallest suitable spot.' },
    { name: 'best fit vs first fit', kind: 'edge', input: [two, { op: 'park', plate: 'B1', size: 'S' }, { op: 'park', plate: 'B2', size: 'S' }, { op: 'strategy', name: 'first' }, { op: 'park', plate: 'B3', size: 'S' }], expected: ['lot with 2 level(s)', 'B1 → L1-1 (S)', 'B2 → L2-1 (S)', 'strategy first', 'B3 → L1-2 (M)'], why: 'Best fit goes up a level to find a small spot; first fit takes the medium spot.' },
    { name: 'full lot, then a spot frees', kind: 'failure', input: [{ op: 'lot', levels: ['M'] }, { op: 'park', plate: 'C1', size: 'M' }, { op: 'park', plate: 'C2', size: 'M' }, { op: 'park', plate: 'BUS', size: 'L' }, { op: 'leave', plate: 'C1' }, { op: 'park', plate: 'C2', size: 'M' }], expected: ['lot with 1 level(s)', 'C1 → L1-1 (M)', 'refused: no spot for M', 'refused: no spot for L', 'C1 left L1-1', 'C2 → L1-1 (M)'], why: 'No spot, no entry; a bus never fits a medium spot.' },
  ],
  invalid: [
    { name: 'leave without parking', input: [two, { op: 'leave', plate: 'X' }], error: 'not parked', why: 'Only parked vehicles can leave.' },
    { name: 'park twice', input: [two, { op: 'park', plate: 'A', size: 'M' }, { op: 'park', plate: 'A', size: 'M' }], error: 'already parked', why: 'A plate is in one place.' },
    { name: 'bad layout', input: [{ op: 'lot', levels: ['SXL'] }], error: 'Unknown spot size', why: 'Layouts use S, M and L only.' },
  ],
  edgeCases: ['Only larger spots left for a small vehicle.', 'Switching strategy while vehicles are parked.', 'A lot with no spot of some size.', 'Leaving and re-entering with the same plate.'],
  extensions: ['EV charging spots preferred for electric vehicles.', 'Reserved spots by permit.', 'Entry/exit gates issuing tickets (combine with problem 2).'],
  alternatives: [
    { name: 'Free-spot lists per size (priority queues)', tradeoff: 'O(log n) allocation for large lots; more bookkeeping on leave.' },
    { name: 'Vehicle subclasses (Car, Bike, Bus)', tradeoff: 'Natural to read; size is the only behaviour difference, so a field suffices.' },
  ],
  tradeoffs: [
    { decision: 'Allocation cost', chose: 'Linear scan', gaveUp: 'Speed on lots with thousands of spots.' },
    { decision: 'Vehicle types', chose: 'Size field', gaveUp: 'Type-specific behaviour via subclasses.' },
  ],
  hints: ['What decides whether a vehicle can use a spot?', 'Which part of the design would an operator want to change?', 'Spot.fits for the rule; a SpotStrategy for the choice; the lot only coordinates.'],
  rubric: [
    { dimension: 'Model', weak: 'Arrays of booleans.', solid: 'Lot, Level, Spot, Vehicle.', strong: 'Clear ownership and a fit rule on Spot.' },
    { dimension: 'Allocation', weak: 'Hard-coded.', solid: 'One rule in a method.', strong: 'Strategy with at least two rules compared.' },
    { dimension: 'Invariants', weak: 'Double parking possible.', solid: 'Checks.', strong: 'Plate → spot index keeps both sides consistent.' },
    { dimension: 'Scope', weak: 'Mixes fees and hardware.', solid: 'Separates them.', strong: 'Explains the boundary with ticketing.' },
  ],
  requirementChanges: [
    { change: 'Buses take three consecutive medium spots when no large spot is free.', impact: 'A vehicle may hold several spots.', response: 'Spot assignment returns a list; a strategy scans for consecutive runs on one level; leave frees all.' },
    { change: 'Level 1 is reserved for staff on weekdays.', impact: 'Allocation depends on who and when.', response: 'A decorator strategy filters out reserved levels before delegating to best fit.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Layout "LM", best fit, a bike arrives. Which spot?', options: ['L1-1 (L)', 'L1-2 (M)'], answer: 1, why: 'Smallest fitting size is M.' },
    { competency: 'conceptual', prompt: 'Why does Spot have fits() rather than the lot checking sizes?', answer: 'The spot knows its own size and occupancy; keeping the rule there means every strategy uses the same definition of “fits”.', why: 'Information expert.' },
  ],
};
