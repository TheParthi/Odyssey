import { lldCredit, t, type LldProblem } from '../types.js';

export type LiftOp =
  | { readonly op: 'building'; readonly floors: number; readonly cars: number }
  | { readonly op: 'call'; readonly floor: number }
  | { readonly op: 'go'; readonly car: string; readonly floor: number }
  | { readonly op: 'outage'; readonly car: string }
  | { readonly op: 'step'; readonly times: number };

type Direction = 'up' | 'down' | 'idle';

class Elevator {
  floor = 0;
  direction: Direction = 'idle';
  inService = true;
  readonly stops = new Set<number>();
  constructor(readonly id: string) {}

  /** The direction it will move next: keep going while stops lie ahead (SCAN), else turn, else rest. */
  heading(): Direction {
    if (this.stops.size === 0) return 'idle';
    const above = [...this.stops].some((s) => s > this.floor);
    const below = [...this.stops].some((s) => s < this.floor);
    if (this.direction === 'up' && above) return 'up';
    if (this.direction === 'down' && below) return 'down';
    const nearest = [...this.stops].sort((a, b) => Math.abs(a - this.floor) - Math.abs(b - this.floor) || a - b)[0] ?? this.floor;
    return nearest > this.floor ? 'up' : 'down';
  }

  /** Moves one floor. Returns the floor it opened at, if it stopped. */
  tick(): number | null {
    this.direction = this.heading();
    if (this.direction === 'idle') return null;
    this.floor += this.direction === 'up' ? 1 : -1;
    if (!this.stops.delete(this.floor)) return null;
    if (this.stops.size === 0) this.direction = 'idle';
    return this.floor;
  }
}

interface Dispatcher {
  pick(cars: ReadonlyArray<Elevator>, floor: number, floors: number): Elevator | null;
}

/** Cheapest car: distance if idle or already heading towards the floor; otherwise a turnaround penalty. */
class NearestCarDispatcher implements Dispatcher {
  pick(cars: ReadonlyArray<Elevator>, floor: number, floors: number): Elevator | null {
    let best: Elevator | null = null;
    let bestCost = Infinity;
    for (const car of cars) {
      if (!car.inService) continue;
      const h = car.heading();
      const towards = h === 'idle' || (h === 'up' && floor >= car.floor) || (h === 'down' && floor <= car.floor);
      const cost = Math.abs(floor - car.floor) + (towards ? 0 : 2 * floors);
      if (cost < bestCost) {
        best = car;
        bestCost = cost;
      }
    }
    return best;
  }
}

class Building {
  private time = 0;
  private readonly cars: Elevator[];
  constructor(private readonly floors: number, count: number, private readonly dispatcher: Dispatcher) {
    this.cars = Array.from({ length: count }, (_, i) => new Elevator(`E${String(i + 1)}`));
  }
  call(floor: number): string {
    this.check(floor);
    const car = this.dispatcher.pick(this.cars, floor, this.floors);
    if (car === null) return 'refused: no elevator available';
    if (car.floor === floor && car.stops.size === 0) return `call ${String(floor)} → ${car.id} (already there)`;
    car.stops.add(floor);
    return `call ${String(floor)} → ${car.id}`;
  }
  go(id: string, floor: number): string {
    this.check(floor);
    const car = this.car(id);
    if (!car.inService) return `refused: ${id} is out of service`;
    if (car.floor !== floor) car.stops.add(floor);
    return `${id} button ${String(floor)}`;
  }
  outage(id: string): string {
    const car = this.car(id);
    car.inService = false;
    const moved = [...car.stops];
    car.stops.clear();
    car.direction = 'idle';
    const moves = moved.map((f) => {
      const result = this.call(f);
      return result.startsWith('refused') ? `${String(f)} unassigned` : `${String(f)} → ${result.split('→ ')[1] ?? ''}`;
    });
    return `${id} out of service; ${moves.length === 0 ? 'no stops' : `stops ${moves.join(', ')}`}`;
  }
  step(times: number): string {
    if (!Number.isInteger(times) || times < 1) throw new Error('Steps must be a positive whole number');
    const events: string[] = [];
    for (let i = 0; i < times; i++) {
      this.time += 1;
      for (const car of this.cars) {
        const opened = car.tick();
        if (opened !== null) events.push(`t${String(this.time)}: ${car.id} opens at ${String(opened)}`);
      }
    }
    const status = this.cars.map((c) => `${c.id}@${String(c.floor)} ${c.inService ? c.direction : 'out'}`).join(', ');
    return `${events.length === 0 ? 'no stops' : events.join('; ')} | ${status}`;
  }
  private check(floor: number): void {
    if (!Number.isInteger(floor) || floor < 0 || floor >= this.floors) throw new Error(`Floor ${String(floor)} is outside 0..${String(this.floors - 1)}`);
  }
  private car(id: string): Elevator {
    const c = this.cars.find((x) => x.id === id);
    if (c === undefined) throw new Error(`Unknown elevator ${id}`);
    return c;
  }
}

function simulate(ops: ReadonlyArray<LiftOp>): string[] {
  let b: Building | null = null;
  const need = (): Building => {
    if (b === null) throw new Error('Create the building first');
    return b;
  };
  return ops.map((o) => {
    switch (o.op) {
      case 'building':
        b = new Building(o.floors, o.cars, new NearestCarDispatcher());
        return `${String(o.floors)} floors, ${String(o.cars)} car(s)`;
      case 'call':
        return need().call(o.floor);
      case 'go':
        return need().go(o.car, o.floor);
      case 'outage':
        return need().outage(o.car);
      case 'step':
        return need().step(o.times);
    }
  });
}

const source = { number: 10, title: 'Elevator System', level: 'Intermediate', origin: 'owner-brief' } as const;
const tower: LiftOp = { op: 'building', floors: 10, cars: 2 };

export const l10: LldProblem<ReadonlyArray<LiftOp>, string[]> = {
  id: 'lld-10',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Elevator System', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/elevator-system.md' },
    { label: 'techinterview.org — Low-level design: elevator system', url: 'https://www.techinterview.org/post/3233463535/low-level-design-elevator-system/' },
    { label: 'Hello Interview — Elevator LLD breakdown', url: 'https://www.hellointerview.com/learn/low-level-design/problem-breakdowns/elevator' },
  ]),
  statement:
    'Design the control software for a bank of elevators. Hall calls are assigned to a car by a dispatching rule; buttons inside a car add stops; each car serves stops in its current direction before turning (SCAN). Time advances in steps of one floor. A car can be taken out of service, and its pending stops go to the others.',
  functional: ['Assign a hall call to the cheapest car.', 'Accept in-car floor buttons.', 'Move one floor per step, open at stops, keep direction while stops lie ahead.', 'Take a car out of service and re-dispatch its stops.'],
  nonFunctional: ['Deterministic: the same inputs give the same movements.', 'Dispatching rule replaceable without touching car movement.'],
  clarifying: [
    { question: 'Car capacity and weight?', assumption: 'Ignored here.' },
    { question: 'Up/down hall buttons?', assumption: 'A single call per floor in this version.' },
    { question: 'Tie between cars?', assumption: 'The lower-numbered car wins.' },
  ],
  entities: [
    { name: 'Building', responsibility: 'Validates requests, advances time, coordinates cars.' },
    { name: 'Elevator', responsibility: 'Its floor, direction and stop set; moves one floor per tick.' },
    { name: 'Dispatcher', responsibility: 'The rule for choosing a car for a hall call.' },
    { name: 'NearestCarDispatcher', responsibility: 'Distance cost with a penalty for cars heading away.' },
  ],
  relationships: [
    { from: 'Building', to: 'Elevator', kind: 'composition', multiplicity: '1 → 1..*', why: 'Cars belong to the building.' },
    { from: 'Building', to: 'Dispatcher', kind: 'association', multiplicity: '1 → 1', why: 'Hall calls are delegated to the dispatcher.' },
    { from: 'NearestCarDispatcher', to: 'Dispatcher', kind: 'realization', multiplicity: '', why: 'One dispatching rule.' },
    { from: 'Dispatcher', to: 'Elevator', kind: 'dependency', multiplicity: '', why: 'Reads car state to compute costs.' },
  ],
  model: {
    types: [
      t('bld', 'Building', 'class', ['call:control', 'go:control', 'outage:control', 'step:control'], [['cars', 'car'], ['dispatcher', 'disp']]),
      t('car', 'Elevator', 'class', ['heading:motion', 'tick:motion']),
      t('disp', 'Dispatcher', 'interface', ['pick:dispatch']),
      t('near', 'NearestCarDispatcher', 'class', ['pick:dispatch'], [], ['disp']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'Dispatcher', why: 'Buildings tune dispatching (zoning, peak modes) without changing how a car moves.' },
    { name: 'State (direction as state)', where: 'Elevator.heading / tick', why: 'What a car does next depends on its direction state and remaining stops — the SCAN rule.' },
  ],
  simulate,
  code: [
    { src: "if (this.direction === 'up' && above) return 'up';", what: 'Keep going up while stops remain above.', why: 'SCAN avoids zig-zagging and starving far floors.', how: 'Same rule for down; otherwise turn toward the nearest stop.' },
    { src: 'if (!this.stops.delete(this.floor)) return null;', what: 'Open only at a requested floor.', why: 'Set delete tells us in one call whether it was a stop.', how: 'Returns the floor when the car opens.' },
    { src: 'const cost = Math.abs(floor - car.floor) + (towards ? 0 : 2 * floors);', what: 'Distance, plus a penalty for cars heading away.', why: 'A near car moving away will take far longer than its distance suggests.', how: 'Strict < keeps the lowest id on ties.', alternative: 'Estimate full time including every pending stop.' },
    { src: 'const result = this.call(f);', what: 'Stops of a failed car are re-dispatched.', why: 'Waiting passengers must not be forgotten.', how: 'Each stop goes back through the normal dispatcher.' },
    { src: 'this.time += 1;', what: 'Discrete time: one floor per step for every car.', why: 'Makes the simulation deterministic and testable.', how: 'Events record the step number.' },
  ],
  sample: [tower, { op: 'call', floor: 5 }, { op: 'step', times: 5 }],
  cases: [
    { name: 'idle cars, nearest wins', kind: 'example', input: [tower, { op: 'call', floor: 5 }, { op: 'step', times: 5 }, { op: 'call', floor: 3 }], expected: ['10 floors, 2 car(s)', 'call 5 → E1', 't5: E1 opens at 5 | E1@5 idle, E2@0 idle', 'call 3 → E1'], why: 'Tie goes to E1; then E1 at 5 is closer to 3 than E2 at 0.' },
    { name: 'direction matters', kind: 'edge', input: [tower, { op: 'go', car: 'E1', floor: 8 }, { op: 'step', times: 2 }, { op: 'call', floor: 1 }, { op: 'call', floor: 5 }, { op: 'step', times: 6 }], expected: ['10 floors, 2 car(s)', 'E1 button 8', 'no stops | E1@2 up, E2@0 idle', 'call 1 → E2', 'call 5 → E1', 't3: E2 opens at 1; t5: E1 opens at 5; t8: E1 opens at 8 | E1@8 idle, E2@1 idle'], why: 'E1 is nearer to floor 1 but heading away; floor 5 is on its way.' },
    { name: 'car out of service', kind: 'failure', input: [tower, { op: 'call', floor: 4 }, { op: 'outage', car: 'E1' }, { op: 'outage', car: 'E2' }, { op: 'call', floor: 2 }], expected: ['10 floors, 2 car(s)', 'call 4 → E1', 'E1 out of service; stops 4 → E2', 'E2 out of service; stops 4 unassigned', 'refused: no elevator available'], why: 'Stops are re-dispatched; with no car left, they are reported unassigned and new calls are refused.' },
  ],
  invalid: [
    { name: 'floor out of range', input: [tower, { op: 'call', floor: 12 }], error: 'outside 0..9', why: 'Only real floors exist.' },
    { name: 'unknown car', input: [tower, { op: 'go', car: 'E9', floor: 1 }], error: 'Unknown elevator', why: 'Cars are E1..En.' },
    { name: 'zero steps', input: [tower, { op: 'step', times: 0 }], error: 'Steps must be', why: 'Time only moves forward.' },
  ],
  edgeCases: ['Call at the floor where an idle car stands.', 'A stop behind a moving car.', 'All cars out of service.', 'Two cars equally near.'],
  extensions: ['Separate up/down hall buttons and direction-aware pickup.', 'Capacity limits that skip full cars.', 'Peak-hour zoning (some cars serve only upper floors).'],
  alternatives: [
    { name: 'FCFS per car', tradeoff: 'Simple; cars zig-zag and far floors wait long.' },
    { name: 'Central optimiser recomputing all assignments each step', tradeoff: 'Better average wait; complex and harder to explain.' },
  ],
  tradeoffs: [
    { decision: 'Assignment timing', chose: 'Fixed at call time', gaveUp: 'Reassignment when a better car frees up.' },
    { decision: 'Time model', chose: 'Discrete steps', gaveUp: 'Realistic door and acceleration times.' },
  ],
  hints: ['What does a car need to remember to decide its next move?', 'Why is “nearest car” wrong when that car is moving away?', 'Stops in a set, direction as state with the SCAN rule, and a pluggable dispatcher with a penalty for heading away.'],
  rubric: [
    { dimension: 'Movement', weak: 'Teleports to floors.', solid: 'Moves step by step.', strong: 'SCAN with direction state.' },
    { dimension: 'Dispatch', weak: 'Random or first car.', solid: 'Nearest car.', strong: 'Direction-aware cost, pluggable.' },
    { dimension: 'Failure', weak: 'Ignored.', solid: 'Out-of-service flag.', strong: 'Stops re-dispatched, refusals when none left.' },
    { dimension: 'Testability', weak: 'Real time and threads.', solid: 'Simulated time.', strong: 'Deterministic steps with ordered events.' },
  ],
  requirementChanges: [
    { change: 'Fire mode: all cars return to the ground floor and ignore calls.', impact: 'A building-wide mode overriding normal behaviour.', response: 'A building state (Normal/Fire); in Fire, calls are refused and each car’s stops are replaced with {0}.' },
    { change: 'Up and down hall buttons.', impact: 'A call has a direction; cars should pick up only passengers going their way.', response: 'Requests become (floor, direction); dispatch cost and stopping check direction.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'E1 at 6 going up to 9; E2 idle at 0. Call at floor 4 goes to…', options: ['E1', 'E2'], answer: 1, why: 'E1 costs 2 + 20 penalty; E2 costs 4.' },
    { competency: 'conceptual', prompt: 'What problem does SCAN prevent?', answer: 'Zig-zagging between near requests while a far floor waits indefinitely; continuing in one direction bounds every wait.', why: 'Fairness and starvation.' },
  ],
};
