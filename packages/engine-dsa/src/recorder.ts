import {
  ZERO_COUNTERS,
  type Counters,
  type Frame,
  type InvariantResult,
  type Snapshot,
} from './types.js';

/**
 * The instrumentation. Structures call these methods instead of using the language's own
 * operators, which is what makes a count a residue of the work (ADR-0015 decision 1).
 *
 * `compare` is the clearest case: a structure that wrote `a < b` would be uncounted, so the
 * only comparison primitive available to a structure in this package is this one.
 */
export class Recorder {
  private c: Counters = ZERO_COUNTERS;
  private readonly frames: Frame[] = [];
  private readonly labels: string[] = [];

  /** Compare two values. Returns negative, zero or positive, and costs one comparison. */
  compare(a: number, b: number): number {
    this.c = { ...this.c, comparisons: this.c.comparisons + 1 };
    return a < b ? -1 : a > b ? 1 : 0;
  }

  read(n = 1): void {
    this.c = { ...this.c, reads: this.c.reads + n };
  }

  write(n = 1): void {
    this.c = { ...this.c, writes: this.c.writes + n };
  }

  move(n = 1): void {
    this.c = { ...this.c, moves: this.c.moves + n };
  }

  allocate(n = 1): void {
    this.c = { ...this.c, allocations: this.c.allocations + n };
  }

  link(n = 1): void {
    this.c = { ...this.c, links: this.c.links + n };
  }

  get counters(): Counters {
    return this.c;
  }

  /**
   * Record one inspectable step.
   *
   * Every frame the learner can ever see passes through here, which is what lets ADR-0015
   * decision 3 hold: the visualisation renders emitted steps and nothing else, so there is no
   * path by which an interpolated or imagined state reaches the screen.
   */
  step(label: string, snapshot: Snapshot, invariants: ReadonlyArray<InvariantResult>): void {
    this.labels.push(label);
    this.frames.push({ snapshot, counters: this.c, invariants });
  }

  get recorded(): ReadonlyArray<{ label: string; frame: Frame }> {
    return this.frames.map((frame, i) => ({ label: this.labels[i] ?? '', frame }));
  }

  get intact(): boolean {
    return this.frames.every((f) => f.invariants.every((i) => i.holds));
  }
}
