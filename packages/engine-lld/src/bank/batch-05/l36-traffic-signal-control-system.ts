import { lldCredit, t, type LldProblem } from '../types.js';

export interface PhaseSpec {
  readonly name: string;
  readonly green: number;
  readonly yellow: number;
}

export type SignalOp =
  | { readonly op: 'setup'; readonly phases: ReadonlyArray<PhaseSpec>; readonly allRed: number }
  | { readonly op: 'tick'; readonly seconds: number }
  | { readonly op: 'status' }
  | { readonly op: 'emergency'; readonly phase: string }
  | { readonly op: 'clear' }
  | { readonly op: 'flash'; readonly on: boolean };

/** State pattern: each signal state knows how long it lasts and what comes next. */
interface SignalState {
  describe(): string;
  duration(c: Controller): number;
  next(c: Controller): SignalState;
}

class GreenState implements SignalState {
  constructor(readonly phase: number) {}
  describe(): string {
    return 'green';
  }
  duration(c: Controller): number {
    // An emergency vehicle's direction stays green until the emergency is cleared.
    return c.preempt === this.phase ? Infinity : c.phase(this.phase).green;
  }
  next(): SignalState {
    return new YellowState(this.phase);
  }
}

class YellowState implements SignalState {
  constructor(readonly phase: number) {}
  describe(): string {
    return 'yellow';
  }
  duration(c: Controller): number {
    return c.phase(this.phase).yellow;
  }
  next(c: Controller): SignalState {
    // Maintenance requested during this yellow: the junction flashes red once the yellow ends.
    if (c.toFlash) {
      c.toFlash = false;
      return new FlashingState();
    }
    return new AllRedState(c.preempt ?? (this.phase + 1) % c.phases.length);
  }
}

/** A short all-red gap clears the junction before the next direction moves. */
class AllRedState implements SignalState {
  constructor(readonly upcoming: number) {}
  describe(): string {
    return 'all red';
  }
  duration(c: Controller): number {
    return c.allRed;
  }
  next(c: Controller): SignalState {
    return new GreenState(c.preempt ?? this.upcoming);
  }
}

class FlashingState implements SignalState {
  describe(): string {
    return 'flashing red';
  }
  duration(): number {
    return Infinity;
  }
  next(): SignalState {
    return this;
  }
}

class Controller {
  now = 0;
  preempt: number | null = null;
  toFlash = false;
  private state: SignalState;
  private left: number;
  constructor(readonly phases: ReadonlyArray<PhaseSpec>, readonly allRed: number) {
    if (phases.length < 2) throw new Error('A junction needs at least two phases');
    for (const p of phases) if (!Number.isInteger(p.green) || p.green < 1 || !Number.isInteger(p.yellow) || p.yellow < 1) throw new Error('Green and yellow must be positive whole seconds');
    if (!Number.isInteger(allRed) || allRed < 0) throw new Error('All-red must be a whole number of seconds');
    this.state = new GreenState(0);
    this.left = this.state.duration(this);
  }
  phase(i: number): PhaseSpec {
    const p = this.phases[i];
    if (p === undefined) throw new Error(`No phase ${String(i)}`);
    return p;
  }
  index(name: string): number {
    const i = this.phases.findIndex((p) => p.name === name);
    if (i < 0) throw new Error(`Unknown phase ${name}`);
    return i;
  }
  label(s: SignalState = this.state): string {
    if (s instanceof GreenState || s instanceof YellowState) return `${this.phase(s.phase).name} ${s.describe()}`;
    return s.describe();
  }

  tick(seconds: number): string {
    if (!Number.isInteger(seconds) || seconds < 0) throw new Error('Seconds must be a whole number of at least 0');
    const changes: string[] = [];
    let rest = seconds;
    while (rest >= this.left) {
      rest -= this.left;
      this.now += this.left;
      this.enter(this.state.next(this));
      const held = this.left === Infinity && this.state instanceof GreenState ? ' (held)' : '';
      changes.push(`t=${String(this.now)} ${this.label()}${held}`);
    }
    this.left -= rest;
    this.now += rest;
    return changes.length === 0 ? `no change (t=${String(this.now)})` : changes.join('; ');
  }

  status(): string {
    if (this.state instanceof FlashingState) return `t=${String(this.now)}: flashing red`;
    if (this.left === Infinity) return `t=${String(this.now)}: ${this.label()} (held for emergency)`;
    return `t=${String(this.now)}: ${this.label()} (${String(this.left)} s left)`;
  }

  emergency(name: string): string {
    const target = this.index(name);
    if (this.state instanceof FlashingState || this.toFlash) return 'refused: signal is in maintenance';
    if (this.preempt !== null) return `refused: emergency for ${this.phase(this.preempt).name} already active`;
    this.preempt = target;
    if (this.state instanceof GreenState) {
      if (this.state.phase === target) {
        this.left = Infinity;
        return `emergency for ${name}: ${name} green held`;
      }
      // Cut the current green short, but never skip yellow: drivers need the warning.
      this.enter(new YellowState(this.state.phase));
      return `emergency for ${name}: t=${String(this.now)} ${this.label()}`;
    }
    return `emergency for ${name}: ${name} green after ${this.label()}`;
  }

  clear(): string {
    if (this.preempt === null) return 'refused: no emergency active';
    this.preempt = null;
    if (this.state instanceof GreenState && this.left === Infinity) {
      this.left = this.state.duration(this);
      return `emergency cleared at t=${String(this.now)}: ${this.label()} for ${String(this.left)} s`;
    }
    return `emergency cleared at t=${String(this.now)}`;
  }

  flash(on: boolean): string {
    if (on) {
      if (this.state instanceof FlashingState || this.toFlash) return 'refused: already in maintenance';
      this.preempt = null;
      // Never skip yellow: a green ends through yellow, and the junction flashes red after it.
      if (this.state instanceof GreenState) this.enter(new YellowState(this.state.phase));
      if (this.state instanceof YellowState) {
        this.toFlash = true;
        return `t=${String(this.now)} ${this.label()} (entering maintenance)`;
      }
      this.enter(new FlashingState());
      return `t=${String(this.now)} ${this.label()} (maintenance)`;
    }
    if (this.toFlash) {
      this.toFlash = false;
      return `t=${String(this.now)} maintenance cancelled: ${this.label()}`;
    }
    if (!(this.state instanceof FlashingState)) return 'refused: not in maintenance';
    // Leave through an all-red gap: no direction goes green straight from flashing red.
    this.enter(new AllRedState(0));
    return `t=${String(this.now)} ${this.label()} (leaving maintenance)`;
  }

  private enter(s: SignalState): void {
    this.state = s;
    this.left = s.duration(this);
  }
}

function simulate(ops: ReadonlyArray<SignalOp>): string[] {
  let c: Controller | null = null;
  const need = (): Controller => {
    if (c === null) throw new Error('Set up the junction first');
    return c;
  };
  return ops.map((o) => {
    switch (o.op) {
      case 'setup': {
        c = new Controller(o.phases, o.allRed);
        const total = o.phases.reduce((s, p) => s + p.green + p.yellow + o.allRed, 0);
        return `cycle: ${o.phases.map((p) => `${p.name} ${String(p.green)}+${String(p.yellow)}`).join(', ')}, all-red ${String(o.allRed)} (${String(total)} s)`;
      }
      case 'tick':
        return need().tick(o.seconds);
      case 'status':
        return need().status();
      case 'emergency':
        return need().emergency(o.phase);
      case 'clear':
        return need().clear();
      case 'flash':
        return need().flash(o.on);
    }
  });
}

const source = { number: 36, title: 'Traffic Signal Control System', level: 'Easy', origin: 'added-from-public-list' } as const;
const setup: SignalOp = { op: 'setup', phases: [{ name: 'NS', green: 30, yellow: 5 }, { name: 'EW', green: 20, yellow: 5 }], allRed: 2 };
const SETUP_LINE = 'cycle: NS 30+5, EW 20+5, all-red 2 (64 s)';
const tick = (seconds: number): SignalOp => ({ op: 'tick', seconds });

export const l36: LldProblem<ReadonlyArray<SignalOp>, string[]> = {
  id: 'lld-36',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — traffic signal', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/traffic-signal.md' },
    { label: 'cses-analyses LLD notes — traffic signal', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/traffic-signal' },
  ]),
  statement:
    'Design the controller for a road junction: directions (phases) take turns — green, then yellow, then a short all-red gap before the next phase goes green. An emergency vehicle can request its direction: the current green ends through yellow (never skipped) and the requested direction stays green until the emergency is cleared. A maintenance mode switches the junction to flashing red. Time advances in ticks so behaviour is testable.',
  functional: ['Configure phases with green and yellow durations and an all-red gap.', 'Advance time and report every change.', 'Emergency pre-emption with hold and clear.', 'Maintenance flashing mode; resume at the first phase.', 'Report the current state and time left.'],
  nonFunctional: ['Never two directions green at once; yellow is never skipped.', 'New states (e.g. pedestrian phase) without rewriting the controller.', 'Deterministic timing.'],
  clarifying: [
    { question: 'What happens to the cycle after an emergency?', assumption: 'The held direction gets a fresh full green, then the normal order continues.' },
    { question: 'Emergency during yellow or all-red?', assumption: 'The sequence finishes, then the requested direction goes green.' },
    { question: 'Two emergencies?', assumption: 'Refused while one is active.' },
  ],
  entities: [
    { name: 'Controller', responsibility: 'Clock, current state, time left, pre-emption, maintenance.' },
    { name: 'SignalState', responsibility: 'Duration and successor of one signal state.' },
    { name: 'GreenState', responsibility: 'A phase moving; held while pre-empted.' },
    { name: 'YellowState', responsibility: 'Warning before stopping.' },
    { name: 'AllRedState', responsibility: 'Clearance gap; picks the next phase.' },
    { name: 'FlashingState', responsibility: 'Maintenance: all-way stop.' },
  ],
  relationships: [
    { from: 'Controller', to: 'SignalState', kind: 'association', multiplicity: '1 → 1 (current)', why: 'Behaviour depends on the current state.' },
    { from: 'GreenState', to: 'SignalState', kind: 'realization', multiplicity: '', why: 'One signal state.' },
    { from: 'YellowState', to: 'SignalState', kind: 'realization', multiplicity: '', why: 'One signal state.' },
    { from: 'AllRedState', to: 'SignalState', kind: 'realization', multiplicity: '', why: 'One signal state.' },
    { from: 'FlashingState', to: 'SignalState', kind: 'realization', multiplicity: '', why: 'One signal state.' },
  ],
  model: {
    types: [
      t('ctl', 'Controller', 'class', ['tick:signals', 'status:signals', 'emergency:signals', 'clear:signals', 'flash:signals', '-enter:signals'], [['state', 'st']]),
      t('st', 'SignalState', 'interface', ['describe:state', 'duration:state', 'next:state']),
      t('green', 'GreenState', 'class', ['describe:state', 'duration:state', 'next:state'], [], ['st']),
      t('yellow', 'YellowState', 'class', ['describe:state', 'duration:state', 'next:state'], [], ['st']),
      t('red', 'AllRedState', 'class', ['describe:state', 'duration:state', 'next:state'], [], ['st']),
      t('flash', 'FlashingState', 'class', ['describe:state', 'duration:state', 'next:state'], [], ['st']),
    ],
  },
  patterns: [
    { name: 'State', where: 'SignalState and its four states', why: 'Each state owns its duration and successor; the controller just advances.' },
    { name: 'Controller with an injected clock', where: 'Controller.tick', why: 'Time is input, so emergencies and boundaries are testable to the second.' },
  ],
  simulate,
  code: [
    { src: '// An emergency vehicle\'s direction stays green until the emergency is cleared.', what: 'Hold by infinite duration.', why: 'No special case in the tick loop.', how: 'clear() gives it a normal green again.' },
    { src: 'return c.preempt === this.phase ? Infinity : c.phase(this.phase).green;', what: 'Green duration depends on pre-emption.', why: 'The state, not the controller, decides how long it lasts.', how: 'Infinity means “until cleared”.' },
    { src: 'return new AllRedState(c.preempt ?? (this.phase + 1) % c.phases.length);', what: 'Next phase in order, unless pre-empted.', why: 'Round-robin keeps every direction served.', how: 'Pre-emption jumps to the requested phase.' },
    { src: 'while (rest >= this.left) {', what: 'Possibly several changes in one tick.', why: 'A long tick may cross yellow, all-red and green.', how: 'Each crossing is reported with its exact time.' },
    { src: '// Cut the current green short, but never skip yellow: drivers need the warning.', what: 'Safe pre-emption.', why: 'Jumping from green to red causes crashes.', how: 'Enter yellow now.' },
    { src: '// Never skip yellow: a green ends through yellow, and the junction flashes red after it.', what: 'Safe entry into maintenance.', why: 'Green straight to flashing red gives drivers no warning.', how: 'Enter yellow and mark the request; YellowState.next returns FlashingState.' },
    { src: '// Leave through an all-red gap: no direction goes green straight from flashing red.', what: 'Safe exit from maintenance.', why: 'The junction is cleared before the first phase moves.', how: 'AllRedState(0) leads to the first phase green.' },
  ],
  sample: [setup, tick(31)],
  cases: [
    {
      name: 'a full cycle with exact change times',
      kind: 'example',
      input: [setup, { op: 'status' }, tick(31), tick(10), { op: 'status' }, tick(25)],
      expected: [SETUP_LINE, 't=0: NS green (30 s left)', 't=30 NS yellow', 't=35 all red; t=37 EW green', 't=41: EW green (16 s left)', 't=57 EW yellow; t=62 all red; t=64 NS green'],
      why: 'Green 30 → yellow 5 → all-red 2 → EW green 20 → yellow 5 → all-red 2 → back to NS.',
    },
    {
      name: 'emergency pre-emption, hold, clear',
      kind: 'edge',
      input: [setup, tick(10), { op: 'emergency', phase: 'EW' }, tick(20), tick(100), { op: 'status' }, { op: 'clear' }, tick(21)],
      expected: [SETUP_LINE, 'no change (t=10)', 'emergency for EW: t=10 NS yellow', 't=15 all red; t=17 EW green (held)', 'no change (t=130)', 't=130: EW green (held for emergency)', 'emergency cleared at t=130: EW green for 20 s', 't=150 EW yellow'],
      why: 'NS ends early but through yellow; EW stays green until cleared, then gets a normal 20 s.',
    },
    {
      name: 'already green, double emergency, maintenance',
      kind: 'failure',
      input: [setup, { op: 'emergency', phase: 'NS' }, { op: 'emergency', phase: 'EW' }, { op: 'clear' }, { op: 'clear' }, { op: 'flash', on: true }, tick(50), { op: 'emergency', phase: 'EW' }, { op: 'status' }, { op: 'flash', on: false }, tick(30)],
      expected: [SETUP_LINE, 'emergency for NS: NS green held', 'refused: emergency for NS already active', 'emergency cleared at t=0: NS green for 30 s', 'refused: no emergency active', 't=0 NS yellow (entering maintenance)', 't=5 flashing red', 'refused: signal is in maintenance', 't=50: flashing red', 't=50 all red (leaving maintenance)', 't=52 NS green'],
      why: 'Refusals change nothing; maintenance starts only after the NS yellow, and leaving it goes through all-red before the first phase is green again.',
    },
    {
      name: 'maintenance never skips yellow',
      kind: 'edge',
      input: [setup, tick(10), { op: 'flash', on: true }, { op: 'status' }, { op: 'emergency', phase: 'NS' }, { op: 'flash', on: true }, tick(5), { op: 'flash', on: false }, { op: 'flash', on: false }, tick(2), tick(30)],
      expected: [SETUP_LINE, 'no change (t=10)', 't=10 NS yellow (entering maintenance)', 't=10: NS yellow (5 s left)', 'refused: signal is in maintenance', 'refused: already in maintenance', 't=15 flashing red', 't=15 all red (leaving maintenance)', 'refused: not in maintenance', 't=17 NS green', 't=47 NS yellow'],
      why: 'A green ends through its full yellow before flashing; a second request and an emergency are refused while it is pending; leaving goes through all-red.',
    },
    {
      name: 'maintenance from yellow and all-red, and a cancelled request',
      kind: 'edge',
      input: [setup, tick(32), { op: 'flash', on: true }, { op: 'flash', on: false }, tick(3), { op: 'flash', on: true }, tick(10)],
      expected: [SETUP_LINE, 't=30 NS yellow', 't=32 NS yellow (entering maintenance)', 't=32 maintenance cancelled: NS yellow', 't=35 all red', 't=35 flashing red (maintenance)', 'no change (t=45)'],
      why: 'A yellow already running finishes first; cancelling lets the normal cycle continue; from all-red (already red) flashing starts at once.',
    },
  ],
  invalid: [
    { name: 'one phase', input: [{ op: 'setup', phases: [{ name: 'NS', green: 30, yellow: 5 }], allRed: 2 }], error: 'at least two phases', why: 'Nothing to alternate.' },
    { name: 'unknown phase', input: [setup, { op: 'emergency', phase: 'XY' }], error: 'Unknown phase', why: 'No such direction.' },
    { name: 'tick before setup', input: [tick(5)], error: 'Set up the junction first', why: 'No controller yet.' },
  ],
  edgeCases: ['A tick that ends exactly on a change.', 'Emergency during all-red.', 'Zero-second all-red.', 'A tick of 0 seconds.'],
  extensions: ['Pedestrian phase on button press.', 'Sensor-actuated green that ends early when the road is empty.', 'Coordinated junctions (green waves) with offsets.', 'Fault detection: lamp failure switches to flashing.'],
  alternatives: [
    { name: 'One big switch on an enum in tick()', tradeoff: 'Compact; every new state edits the loop and the emergency logic.' },
    { name: 'Timer callbacks per state', tradeoff: 'Real-time friendly; hard to test without fake timers.' },
  ],
  tradeoffs: [
    { decision: 'Pre-emption', chose: 'Through yellow and all-red', gaveUp: 'A few seconds of emergency response.' },
    { decision: 'After clear', chose: 'Full green for the held phase', gaveUp: 'Returning immediately to the interrupted phase.' },
  ],
  hints: ['List the states a junction can be in and what follows each.', 'If an emergency arrives during NS green, what must drivers on NS see next?', 'State objects with duration and next; a controller that advances time across several states per tick; pre-emption as a target the states consult.'],
  rubric: [
    { dimension: 'Safety', weak: 'Green to red directly.', solid: 'Yellow.', strong: 'Yellow and all-red always; pre-emption respects them.' },
    { dimension: 'Design', weak: 'Flags and ifs.', solid: 'Enum.', strong: 'State pattern; controller unaware of individual states’ rules.' },
    { dimension: 'Time', weak: 'Real timers.', solid: 'Ticks.', strong: 'Multi-change ticks with exact timestamps.' },
    { dimension: 'Modes', weak: 'Normal only.', solid: 'Emergency.', strong: 'Emergency hold/clear and maintenance.' },
  ],
  requirementChanges: [
    { change: 'Add a pedestrian phase after every cycle.', impact: 'New state in the sequence.', response: 'A WalkState after the last all-red; AllRed.next decides when.' },
    { change: 'Left-turn arrows for EW.', impact: 'Another phase.', response: 'A third PhaseSpec; round-robin handles it.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'At t=0 NS is green (30 s). An emergency for EW arrives at t=20. When does EW turn green?', options: ['t=27', 't=20', 't=37'], answer: 0, why: 'Yellow 5 (to 25), all-red 2 (to 27).' },
    { competency: 'transfer', prompt: 'Name another system where state objects own their own timing and successor.', answer: 'A vending or washing-machine cycle, a TCP connection’s states, or a game character’s animation states.', why: 'Same State pattern.' },
  ],
};
