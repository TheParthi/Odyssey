import { checkInvariants } from '../invariants.js';
import type { Recorder } from '../recorder.js';
import type { Snapshot } from '../types.js';

/**
 * A dynamic array with a real backing store and a real capacity.
 *
 * The capacity is the point. A learner who has only used a language's list type has never seen
 * the reallocation, so `append` is "free" in their head. Here the growth is an actual allocation
 * with actual element moves, counted at the site that performs them, and the amortised cost is
 * something the learner measures rather than reads.
 */
export class DynArray {
  /** The backing store. `null` means a slot exists but holds nothing. */
  private slots: Array<number | null>;
  private len = 0;

  constructor(
    private readonly rec: Recorder,
    initialCapacity = 2,
  ) {
    this.slots = new Array<number | null>(initialCapacity).fill(null);
    this.rec.allocate();
  }

  get length(): number {
    return this.len;
  }

  get capacity(): number {
    return this.slots.length;
  }

  snapshot(cursor: ReadonlyArray<number> = [], window?: { lo: number; hi: number }): Snapshot {
    const base = {
      kind: 'array' as const,
      cells: this.slots.map((value, index) => ({ index, value })),
      length: this.len,
      capacity: this.slots.length,
      cursor,
    };
    return window === undefined ? base : { ...base, window };
  }

  private emit(label: string, cursor: ReadonlyArray<number> = [], window?: { lo: number; hi: number }): void {
    const snap = this.snapshot(cursor, window);
    this.rec.step(label, snap, checkInvariants(snap));
  }

  /** Double the capacity, moving every element into the new store. Counted, not assumed. */
  private grow(): void {
    const next = new Array<number | null>(Math.max(1, this.slots.length * 2)).fill(null);
    this.rec.allocate();
    this.emit(
      `capacity ${String(this.slots.length)} is full — allocate ${String(next.length)} slots`,
      [],
    );
    for (let i = 0; i < this.len; i++) {
      this.rec.read();
      next[i] = this.slots[i] ?? null;
      this.rec.write();
      this.rec.move();
    }
    this.slots = next;
    this.emit(`moved ${String(this.len)} element(s) into the new store`, []);
  }

  append(value: number): void {
    if (this.len === this.slots.length) this.grow();
    this.slots[this.len] = value;
    this.rec.write();
    this.len += 1;
    this.emit(`append ${String(value)} at index ${String(this.len - 1)}`, [this.len - 1]);
  }

  /** Insert at an index, shifting the tail right. Every shift is one counted move. */
  insertAt(index: number, value: number): void {
    if (this.len === this.slots.length) this.grow();
    for (let i = this.len - 1; i >= index; i--) {
      this.rec.read();
      this.slots[i + 1] = this.slots[i] ?? null;
      this.rec.write();
      this.rec.move();
      this.emit(
        `shift index ${String(i)} to ${String(i + 1)} to make room`,
        [i, i + 1],
      );
    }
    this.slots[index] = value;
    this.rec.write();
    this.len += 1;
    this.emit(`write ${String(value)} into the gap at index ${String(index)}`, [index]);
  }

  /** Remove at an index, shifting the tail left. */
  removeAt(index: number): number | null {
    this.rec.read();
    const gone = this.slots[index] ?? null;
    for (let i = index; i < this.len - 1; i++) {
      this.rec.read();
      this.slots[i] = this.slots[i + 1] ?? null;
      this.rec.write();
      this.rec.move();
      this.emit(`shift index ${String(i + 1)} down to ${String(i)}`, [i, i + 1]);
    }
    this.slots[this.len - 1] = null;
    this.rec.write();
    this.len -= 1;
    this.emit(`remove index ${String(index)} — ${String(this.len)} element(s) left`, []);
    return gone;
  }

  get(index: number): number | null {
    this.rec.read();
    const v = this.slots[index] ?? null;
    this.emit(`read index ${String(index)} in one step, whatever the length`, [index]);
    return v;
  }

  set(index: number, value: number): void {
    this.slots[index] = value;
    this.rec.write();
    this.emit(`write ${String(value)} into index ${String(index)}`, [index]);
  }

  /** Walk from the front until the value is found. The cost a search pays without order. */
  linearSearch(value: number): number {
    for (let i = 0; i < this.len; i++) {
      this.rec.read();
      const here = this.slots[i] ?? null;
      if (here !== null && this.rec.compare(here, value) === 0) {
        this.emit(`index ${String(i)} holds ${String(value)} — found`, [i]);
        return i;
      }
      this.emit(`index ${String(i)} is not ${String(value)}`, [i]);
    }
    this.emit(`walked all ${String(this.len)} element(s); ${String(value)} is not here`, []);
    return -1;
  }

  /**
   * Binary search, which requires the array to be sorted and says so.
   *
   * Reported window-first: the learner sees the candidate range halve, which is the thing the
   * logarithm is about, rather than only the probe index.
   */
  binarySearch(value: number): number {
    let lo = 0;
    let hi = this.len - 1;
    this.emit(
      `${String(this.len)} candidate(s) to begin with`,
      [],
      { lo, hi },
    );
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      this.rec.read();
      const here = this.slots[mid] ?? null;
      if (here === null) break;
      const cmp = this.rec.compare(here, value);
      if (cmp === 0) {
        this.emit(`index ${String(mid)} holds ${String(value)} — found`, [mid], { lo, hi });
        return mid;
      }
      if (cmp < 0) {
        lo = mid + 1;
        this.emit(
          `${String(here)} < ${String(value)} — discard the lower half, ${String(Math.max(0, hi - lo + 1))} left`,
          [mid],
          { lo, hi },
        );
      } else {
        hi = mid - 1;
        this.emit(
          `${String(here)} > ${String(value)} — discard the upper half, ${String(Math.max(0, hi - lo + 1))} left`,
          [mid],
          { lo, hi },
        );
      }
    }
    this.emit(`no candidates left; ${String(value)} is not in the array`, [], { lo, hi });
    return -1;
  }

  get values(): ReadonlyArray<number> {
    return this.slots.slice(0, this.len).filter((v): v is number => v !== null);
  }
}
