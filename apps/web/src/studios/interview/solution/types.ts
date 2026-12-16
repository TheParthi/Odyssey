import type { PropKind } from '../../../sim/props.js';

/** What a part is seen to keep, by part id: a few short lines shown under it. */
export type Holds = Readonly<Record<string, ReadonlyArray<string>>>;

/** One thing that happens: something goes from one part to another, or a part works by itself. */
export interface Step {
  readonly from: string;
  /** Null when the part works by itself. */
  readonly to: string | null;
  /** What is carried, in a few words: written on the arrow. */
  readonly carries: string;
  readonly what: string;
  readonly why: string;
  readonly holds: Holds;
  readonly bad: boolean;
}

export interface Run {
  readonly name: string;
  /** The little story this run tells, with its people and values. */
  readonly about: string;
  readonly start: Holds;
  readonly steps: ReadonlyArray<Step>;
}

export interface PartStory {
  /** Short enough for a name plate. */
  readonly name: string;
  /** What it does in this design, in plain words. */
  readonly does: string;
  /** What goes wrong when it is left out. */
  readonly without: string;
  readonly prop?: PropKind;
  /** Someone or something the design talks to and does not own. Drawn after this part. */
  readonly outsideAfter?: string;
}

export interface Solution {
  readonly goal: string;
  readonly idea: string;
  readonly parts: Readonly<Record<string, PartStory>>;
  readonly runs: ReadonlyArray<Run>;
}

/** `a>b` carries something from a to b; `a` alone works by itself. */
export function s(way: string, carries: string, what: string, why: string, holds: Holds = {}, bad = false): Step {
  const [from = '', to] = way.split('>');
  return { from, to: to ?? null, carries, what, why, holds, bad };
}
/** A step that shows something going wrong. */
export const oops = (way: string, carries: string, what: string, why: string, holds: Holds = {}): Step => s(way, carries, what, why, holds, true);
export const part = (name: string, does: string, without: string, more: Pick<PartStory, 'prop' | 'outsideAfter'> = {}): PartStory => ({ name, does, without, ...more });
export const run = (name: string, about: string, steps: ReadonlyArray<Step>, start: Holds = {}): Run => ({ name, about, steps, start });
