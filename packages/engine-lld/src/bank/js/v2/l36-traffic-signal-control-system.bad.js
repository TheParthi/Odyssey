// Planted bug: the walk phase is entered after every all-red, not only after the last phase of the cycle.
// Traffic Signal Control System (lld-36), v2: requirement change "Add a pedestrian phase after every cycle."
// A WalkState follows the all-red after the last phase; AllRedState.next decides when.
// State pattern: each signal state knows how long it lasts and what comes next.

class GreenState {
  constructor(phase) {
    this.phase = phase;
  }
  describe() {
    return 'green';
  }
  duration(c) {
    // An emergency vehicle's direction stays green until the emergency is cleared.
    return c.preempt === this.phase ? Infinity : c.phase(this.phase).green;
  }
  next() {
    return new YellowState(this.phase);
  }
}

class YellowState {
  constructor(phase) {
    this.phase = phase;
  }
  describe() {
    return 'yellow';
  }
  duration(c) {
    return c.phase(this.phase).yellow;
  }
  next(c) {
    // Maintenance requested during this yellow: the junction flashes red once the yellow ends.
    if (c.toFlash) {
      c.toFlash = false;
      return new FlashingState();
    }
    return new AllRedState(c.preempt ?? (this.phase + 1) % c.phases.length);
  }
}

// A short all-red gap clears the junction before the next direction moves.
class AllRedState {
  constructor(upcoming) {
    this.upcoming = upcoming;
  }
  describe() {
    return 'all red';
  }
  duration(c) {
    return c.allRed;
  }
  next(c) {
    // The cycle has ended when the upcoming phase is the first one again: pedestrians cross then.
    if (c.preempt === null && c.walk > 0) return new WalkState();
    return new GreenState(c.preempt ?? this.upcoming);
  }
}

// Every vehicle phase is red while pedestrians cross; then the cycle starts again.
class WalkState {
  describe() {
    return 'pedestrians walk';
  }
  duration(c) {
    return c.walk;
  }
  next(c) {
    return new GreenState(c.preempt ?? 0);
  }
}

class FlashingState {
  describe() {
    return 'flashing red';
  }
  duration() {
    return Infinity;
  }
  next() {
    return this;
  }
}

class Controller {
  constructor(phases, allRed, walk) {
    this.phases = phases;
    this.allRed = allRed;
    this.walk = walk ?? 0;
    if (!Number.isInteger(this.walk) || this.walk < 0) throw new Error('Walk must be a whole number of seconds');
    this.now = 0;
    this.preempt = null;
    this.toFlash = false;
    if (phases.length < 2) throw new Error('A junction needs at least two phases');
    for (const p of phases) if (!Number.isInteger(p.green) || p.green < 1 || !Number.isInteger(p.yellow) || p.yellow < 1) throw new Error('Green and yellow must be positive whole seconds');
    if (!Number.isInteger(allRed) || allRed < 0) throw new Error('All-red must be a whole number of seconds');
    this.state = new GreenState(0);
    this.left = this.state.duration(this);
  }
  phase(i) {
    const p = this.phases[i];
    if (p === undefined) throw new Error(`No phase ${i}`);
    return p;
  }
  index(name) {
    const i = this.phases.findIndex((p) => p.name === name);
    if (i < 0) throw new Error(`Unknown phase ${name}`);
    return i;
  }
  label(s = this.state) {
    if (s instanceof GreenState || s instanceof YellowState) return `${this.phase(s.phase).name} ${s.describe()}`;
    return s.describe();
  }

  tick(seconds) {
    if (!Number.isInteger(seconds) || seconds < 0) throw new Error('Seconds must be a whole number of at least 0');
    const changes = [];
    let rest = seconds;
    while (rest >= this.left) {
      rest -= this.left;
      this.now += this.left;
      this.enter(this.state.next(this));
      const held = this.left === Infinity && this.state instanceof GreenState ? ' (held)' : '';
      changes.push(`t=${this.now} ${this.label()}${held}`);
    }
    this.left -= rest;
    this.now += rest;
    return changes.length === 0 ? `no change (t=${this.now})` : changes.join('; ');
  }

  status() {
    if (this.state instanceof FlashingState) return `t=${this.now}: flashing red`;
    if (this.left === Infinity) return `t=${this.now}: ${this.label()} (held for emergency)`;
    return `t=${this.now}: ${this.label()} (${this.left} s left)`;
  }

  emergency(name) {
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
      return `emergency for ${name}: t=${this.now} ${this.label()}`;
    }
    return `emergency for ${name}: ${name} green after ${this.label()}`;
  }

  clear() {
    if (this.preempt === null) return 'refused: no emergency active';
    this.preempt = null;
    if (this.state instanceof GreenState && this.left === Infinity) {
      this.left = this.state.duration(this);
      return `emergency cleared at t=${this.now}: ${this.label()} for ${this.left} s`;
    }
    return `emergency cleared at t=${this.now}`;
  }

  flash(on) {
    if (on) {
      if (this.state instanceof FlashingState || this.toFlash) return 'refused: already in maintenance';
      this.preempt = null;
      // Never skip yellow: a green ends through yellow, and the junction flashes red after it.
      if (this.state instanceof GreenState) this.enter(new YellowState(this.state.phase));
      if (this.state instanceof YellowState) {
        this.toFlash = true;
        return `t=${this.now} ${this.label()} (entering maintenance)`;
      }
      this.enter(new FlashingState());
      return `t=${this.now} ${this.label()} (maintenance)`;
    }
    if (this.toFlash) {
      this.toFlash = false;
      return `t=${this.now} maintenance cancelled: ${this.label()}`;
    }
    if (!(this.state instanceof FlashingState)) return 'refused: not in maintenance';
    // Leave through an all-red gap: no direction goes green straight from flashing red.
    this.enter(new AllRedState(0));
    return `t=${this.now} ${this.label()} (leaving maintenance)`;
  }

  enter(s) {
    this.state = s;
    this.left = s.duration(this);
  }
}

function simulate(script) {
  let c = null;
  const need = () => {
    if (c === null) throw new Error('Set up the junction first');
    return c;
  };
  return script.map((o) => {
    switch (o.op) {
      case 'setup': {
        c = new Controller(o.phases, o.allRed, o.walk);
        const total = o.phases.reduce((s, p) => s + p.green + p.yellow + o.allRed, 0) + c.walk;
        return `cycle: ${o.phases.map((p) => `${p.name} ${p.green}+${p.yellow}`).join(', ')}, all-red ${o.allRed}${c.walk > 0 ? `, walk ${c.walk}` : ''} (${total} s)`;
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
