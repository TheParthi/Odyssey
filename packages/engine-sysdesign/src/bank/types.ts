/**
 * The shape of one implementation problem in the System Design problem bank.
 *
 * Every problem is a small, deterministic program: a reference `solve` that really runs, a set
 * of cases it must pass, and a recorded step list the studio can play forwards and backwards.
 * Nothing here measures a real system. The numbers are the consequences of the inputs a
 * learner types, computed by the code shown beside them (provenance: `derived` for outputs,
 * `curated` for the prose).
 *
 * The 19 parts the System Design brief (§5) asks every implementation problem to have map onto
 * the fields below; `bank.conformance.test.ts` fails if any of them is missing or empty.
 */

/** One recorded moment of a run: what just happened, in words, and the state after it. */
export interface Step {
  readonly note: string;
  readonly state: Readonly<Record<string, unknown>>;
}

/** Collects steps while `solve` runs. The cap stops a runaway learner input, not a real one. */
export class Recorder {
  readonly steps: Step[] = [];
  constructor(private readonly cap = 500) {}
  step(note: string, state: Readonly<Record<string, unknown>> = {}): void {
    if (this.steps.length >= this.cap) throw new Error(`Stopped after ${String(this.cap)} steps — the input is larger than this exercise is designed for.`);
    // Copy through JSON so a later mutation of the solver's own state cannot rewrite history.
    this.steps.push({ note, state: JSON.parse(JSON.stringify(state)) as Record<string, unknown> });
  }
}

/** A line of the reference implementation, with the explanation the line-by-line standard asks for. */
export interface CodeLine {
  /** Text that must appear, in this order, in the problem's own source file (checked by test). */
  readonly src: string;
  readonly what: string;
  readonly why: string;
  readonly how: string;
  /** Where a real choice was made: what else would work, and what it would cost. */
  readonly alternative?: string;
}

/** `failure`: a case modelling something broken in the system itself (a dead node, a partition). */
export type CaseKind = 'example' | 'edge' | 'failure';

export interface Case<I, O> {
  readonly name: string;
  readonly kind: CaseKind;
  readonly input: I;
  readonly expected: O;
  /** Why this case exists — what it would catch. */
  readonly why: string;
}

export type Competency = 'conceptual' | 'predictive' | 'applicative' | 'diagnostic' | 'independent' | 'transfer';

export interface Question {
  readonly competency: Competency;
  readonly prompt: string;
  /** Multiple choice when present; otherwise a short written answer a human reviews. */
  readonly options?: ReadonlyArray<string>;
  /** Index into `options`, or a model answer for written questions. */
  readonly answer: number | string;
  readonly why: string;
}

export interface SourceLink {
  readonly label: string;
  readonly url: string;
  /**
   * `list`: a page found listing a problem with this title.
   * `same-title`: a page found with this exact title — believed, not checked, to be the same problem.
   */
  readonly relation: 'list' | 'same-title';
  /** How the link was found. None has been opened by a person yet. */
  readonly foundBy: string;
}

export interface Credit {
  /** Where the problem came from, in words. */
  readonly text: string;
  readonly links: ReadonlyArray<SourceLink>;
  readonly opened: false;
  /**
   * `interpreted-from-title`: the checklist gives a title and topics only, so the statement is
   * Odyssey's reading of the title. It has not been compared with the original and may differ.
   * `odyssey-original-inspired-by-topic`: a Premium-marked row. Odyssey's own problem on the same
   * topic, built from the free facts only (title, section, topics); not a version of the original.
   */
  readonly statementBasis: 'interpreted-from-title' | 'odyssey-original-inspired-by-topic';
}

export interface SourceRow {
  /** The checklist's own number. */
  readonly number: number;
  readonly title: string;
  readonly section: string;
  readonly topics: ReadonlyArray<string>;
  readonly difficulty: 'Easy' | 'Medium' | 'Hard';
  readonly access: 'free' | 'premium';
}

export interface BankProblem<I = unknown, O = unknown> {
  /** Stable internal id, `sd-<3-digit source number>`. */
  readonly id: string;
  readonly source: SourceRow;
  readonly credit: Credit;
  /** 1 */ readonly statement: string;
  /** 2 */ readonly scenario: string;
  /** 3 */ readonly requirements: ReadonlyArray<string>;
  readonly constraints: ReadonlyArray<string>;
  /** 4 */ readonly input: string;
  readonly output: string;
  /** 5 */ readonly concepts: ReadonlyArray<string>;
  readonly prerequisites: ReadonlyArray<string>;
  /** 6 */ readonly intuition: string;
  /** 7 */ readonly algorithm: ReadonlyArray<string>;
  /** 8 */ readonly pseudocode: ReadonlyArray<string>;
  /** 9 */ readonly solve: (input: I, rec: Recorder) => O;
  /** 10 */ readonly code: ReadonlyArray<CodeLine>;
  /** 11: the trace comes from running `solve` with a Recorder; `sample` is the input the page opens with. */
  readonly sample: I;
  /** 12 */ readonly cases: ReadonlyArray<Case<I, O>>;
  /** Inputs `solve` must refuse, with a part of the message it must give. */
  readonly invalid: ReadonlyArray<{ readonly name: string; readonly input: I; readonly error: string; readonly why: string }>;
  /** 13 */ readonly failureScenarios: ReadonlyArray<string>;
  /** 14 */ readonly alternatives: ReadonlyArray<{ readonly name: string; readonly tradeoff: string }>;
  /** 15 */ readonly complexity: { readonly time: string; readonly space: string; readonly note: string };
  /** 16 */ readonly mistakes: ReadonlyArray<string>;
  /** 17: weakest first. */ readonly hints: ReadonlyArray<string>;
  /** 18 */ readonly practice: ReadonlyArray<string>;
  /** 19 */ readonly assessment: ReadonlyArray<Question>;
  /** Output comparison. Defaults to deep equality; numeric problems compare to a tolerance. */
  readonly equal?: (actual: O, expected: O) => boolean;
}

/** Runs a problem's reference solution on one input and keeps the trace. */
export function run<I, O>(p: BankProblem<I, O>, input: I): { output: O; steps: ReadonlyArray<Step> } {
  const rec = new Recorder();
  const output = p.solve(input, rec);
  return { output, steps: rec.steps };
}

export const near = (tolerance: number) => (a: number, b: number): boolean => Math.abs(a - b) <= tolerance;

/** Deep equality where numbers may differ by `tolerance` (floating-point arithmetic). */
export function approx(tolerance: number) {
  const eq = (a: unknown, b: unknown): boolean => {
    if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) <= tolerance;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
    if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
      const ka = Object.keys(a).sort();
      const kb = Object.keys(b).sort();
      return eq(ka, kb) && ka.every((k) => eq((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
    }
    return a === b;
  };
  return eq as <T>(a: T, b: T) => boolean;
}
