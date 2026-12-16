import type { sdBank } from '@odyssey/engine-sysdesign';

/**
 * "Code it": the small, important part of a design, written by the learner.
 *
 * Every task has the same shape, so a beginner learns it once: `solve(input)` gets a few settings
 * and a list called `requests`, works through the requests in order, and gives back a list with
 * one answer for each. The part of the design being written is named, so the code and the
 * picture in the Solution tab are about the same thing.
 */

export type Kind = 'number' | 'text' | 'texts';

/** One named value. `records` is a list of small records, each called `one`. */
export type Field =
  | { readonly name: string; readonly kind: Kind; readonly what: string }
  | { readonly name: string; readonly kind: 'records'; readonly one: string; readonly fields: ReadonlyArray<Field>; readonly what: string };

export type Answer = 'text' | 'number' | 'yes or no' | 'list of texts';
export type Row = Readonly<Record<string, unknown>>;
export interface CodeInput {
  readonly requests: ReadonlyArray<Row>;
  readonly [setting: string]: unknown;
}

export interface CodeTask {
  /** The interview prompt it belongs to. */
  readonly id: string;
  /** The part of the design the learner writes, by its id in the Solution. */
  readonly part: string;
  readonly title: string;
  /** What the part must do, as a small story. */
  readonly story: string;
  readonly rules: ReadonlyArray<string>;
  readonly settings: ReadonlyArray<Field>;
  readonly request: ReadonlyArray<Field>;
  readonly answer: Answer;
  readonly answerWhat: string;
  /** One request in a few words, as it is written on a card in the simulation. */
  readonly say: (r: Row) => string;
  readonly hints: ReadonlyArray<string>;
  /** How the solution works, in order. */
  readonly steps: ReadonlyArray<string>;
  /** What a real system does that this small version leaves out. */
  readonly real: string;
  /** The first case is the sample the page opens with. */
  readonly cases: ReadonlyArray<sdBank.Case<CodeInput, ReadonlyArray<unknown>>>;
}

export const num = (name: string, what: string): Field => ({ name, kind: 'number', what });
export const txt = (name: string, what: string): Field => ({ name, kind: 'text', what });
export const txts = (name: string, what: string): Field => ({ name, kind: 'texts', what });
export const rows = (name: string, one: string, fields: ReadonlyArray<Field>, what: string): Field => ({ name, kind: 'records', one, fields, what });

export const example = (name: string, input: CodeInput, expected: ReadonlyArray<unknown>, why: string): sdBank.Case<CodeInput, ReadonlyArray<unknown>> => ({ name, kind: 'example', input, expected, why });
export const edge = (name: string, input: CodeInput, expected: ReadonlyArray<unknown>, why: string): sdBank.Case<CodeInput, ReadonlyArray<unknown>> => ({ name, kind: 'edge', input, expected, why });
