import type { ReactNode } from 'react';
import type { LanguageId } from '../ide/languages.js';
import type { SourceFile } from '../ide/runners/types.js';
import type { ConsoleLine } from '../ide/IdeWorkspace.js';

/**
 * The data contract between a studio (DSA, LLD, SD, SQL) and the shared problem page.
 *
 * The problem page owns layout, keyboard, steps, storage of submissions and notes, and the
 * honest presentation of results. It owns NO running, judging or tracing: every result on screen
 * is something the studio's real engine returned and passed in.
 */

/** One raw input, field name -> the text the learner would type (same shape as DSA `Example.raw`). */
export type Raw = Readonly<Record<string, string>>;

/** Tier for colour and glyph; `label` is the source's own word, never relabelled. */
export interface Difficulty {
  readonly tier: 1 | 2 | 3 | null;
  readonly label: string | null;
  /** The source's own word when `label` is the mapped Easy/Medium/Hard; shown as a tooltip. */
  readonly source?: string;
}

export interface ProblemExample {
  readonly name?: string;
  /** Field -> value, shown in mono. */
  readonly input: ReadonlyArray<readonly [string, string]>;
  readonly output: string;
  readonly explanation?: ReactNode;
}

export interface QuizSpec {
  /** Inputs NOT already shown as examples. */
  readonly inputs: ReadonlyArray<Raw>;
  /** Computes the answer by running real code in the page. Never a typed constant. */
  readonly answer: (raw: Raw) => string;
  /** How the input is shown to the learner. */
  readonly show: (raw: Raw) => ReactNode;
  /** Question wording; default "What does it return for this input?". */
  readonly question?: string;
  /** Where the answer came from, in words; default "Computed by running the brute-force answer in your browser." */
  readonly computedBy?: string;
}

export interface ProblemTabSpec {
  readonly statement: ReactNode;
  /** One line under the statement: topic, source credit link. */
  readonly meta?: ReactNode;
  readonly examples: ReadonlyArray<ProblemExample>;
  readonly constraints: ReadonlyArray<ReactNode>;
  readonly hints: ReadonlyArray<string>;
  readonly quiz: QuizSpec | null;
}

/** One recorded step of a simulation. Steps are recorded, never interpolated. */
export interface SimStep {
  /** 1-based listing line that produced the step. */
  readonly line: number;
  readonly explain: string;
  readonly vars: ReadonlyArray<readonly [string, string]>;
  /** DSA: a `Viz`. Other studios supply `renderPicture` and put anything here. */
  readonly picture: unknown;
}

export type SimResult =
  | { readonly kind: 'steps'; readonly steps: ReadonlyArray<SimStep>; readonly truncated: boolean }
  | { readonly kind: 'refused'; readonly message: string }
  | { readonly kind: 'disagree'; readonly message: string };

export interface LineNoteLike {
  readonly line: number;
  readonly what: string;
  readonly why: string;
  readonly how: string;
  readonly choice: string;
  readonly when: string;
}

export interface Approach {
  readonly key: 'brute' | 'better' | 'optimal' | (string & {});
  readonly name: string;
  readonly listing: string;
  readonly notes: ReadonlyArray<LineNoteLike>;
  readonly complexity: { readonly time: string; readonly space: string; readonly reason: string };
  /** Runs the reference on one input and returns its recorded steps. May be async (a worker). */
  readonly simulate: (raw: Raw) => SimResult | Promise<SimResult>;
}

export interface SolutionTabSpec {
  readonly approaches: ReadonlyArray<Approach>;
  /** Inputs the simulation offers in its picker. */
  readonly inputs: ReadonlyArray<{ readonly name: string; readonly raw: Raw }>;
  /** Draws a step's picture. Omit for DSA (uses `VizView` on `step.picture`). */
  readonly renderPicture?: (step: SimStep) => ReactNode;
}

export interface ExtraTab {
  readonly id: string;
  readonly label: string;
  readonly render: () => ReactNode;
}

export type Verdict = 'accepted' | 'wrong' | 'error' | 'timeout';

export interface Submission {
  /** epoch ms */
  readonly at: number;
  readonly lang: LanguageId | 'sql';
  readonly verdict: Verdict;
  readonly passed: number;
  readonly total: number;
  readonly code: ReadonlyArray<SourceFile>;
}

export interface TestField {
  readonly name: string;
  readonly label: string;
  /** What to type, shown under the box when there is no error. */
  readonly hint?: string;
  readonly multiline?: boolean;
  /** Returns an error sentence, or null when the value parses. */
  readonly validate?: (value: string) => string | null;
}

export interface SampleResult {
  readonly name: string;
  readonly input: string;
  readonly expected: string;
  /** null = not run yet. */
  readonly got: string | null;
  readonly pass: boolean | null;
}

export interface HiddenResult {
  readonly passed: number;
  readonly total: number;
  /** The smallest failing input after shrinking, if any failed. */
  readonly smallestFailing?: { readonly input: string; readonly expected: string; readonly got: string };
}

export interface RunSummary {
  readonly verdict: Verdict;
  readonly passed: number;
  readonly total: number;
  /** milliseconds */
  readonly time?: number;
}

/** The right pane's runners. Every function returns the engine's real result. */
export interface IdeSpec {
  readonly languages: ReadonlyArray<LanguageId>;
  readonly multiFile: boolean;
  readonly starter: (lang: LanguageId) => SourceFile[];
  readonly run: (files: ReadonlyArray<SourceFile>, lang: LanguageId, raw: Raw) => Promise<RunOutcome>;
  /** null = this studio cannot trace learner code at all (the Simulate button is not rendered). */
  readonly simulate:
    | null
    | ((files: ReadonlyArray<SourceFile>, lang: LanguageId, raw: Raw) => Promise<SimResult | { readonly plainRun: RunOutcome; readonly reason: string }>);
  readonly submit: (files: ReadonlyArray<SourceFile>, lang: LanguageId) => Promise<SubmitOutcome>;
  /** Whether Format is offered for a language. SQL: always false (no formatter installed). */
  readonly canFormat: (lang: LanguageId) => boolean;
}

export interface RunOutcome {
  readonly samples: ReadonlyArray<SampleResult>;
  readonly console: ReadonlyArray<ConsoleLine>;
  readonly summary: RunSummary;
}

export interface SubmitOutcome extends RunOutcome {
  readonly hidden: HiddenResult;
}

export interface TestPanelSpec {
  readonly fields: ReadonlyArray<TestField>;
  readonly samples: ReadonlyArray<SampleResult>;
  readonly hiddenCount: number;
}
