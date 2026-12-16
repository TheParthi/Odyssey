import type { Component, ComponentKind, Design, Link } from '../model.js';

/**
 * Content schema for the 18 high-level interview prompts (System Design brief §5, "High-level
 * interview design problems", items 1–18), plus two active parts the brief asks for so the prompt
 * is not a reference article: `experiments` (changes the learner applies to the starter design and
 * runs through the stated queueing model) and `exercises` (design tasks with a self-check).
 *
 * Every number in `capacity` and `experiments` is checked by `interview.conformance.test.ts`
 * against `estimate()` and `analyse()`, so the prose cannot drift from the arithmetic. The model
 * is `modelled`, never `real` (see model.ts): it predicts nothing about any production system.
 */

export interface InterviewLink { readonly label: string; readonly url: string }

export interface InterviewCredit {
  readonly text: string;
  /** Free write-ups on the same prompt, found by web search on 2026-12-07; for comparison only. */
  readonly links: ReadonlyArray<InterviewLink>;
  readonly opened: false;
  /** The prompt is only a title in the checklist; the whole design here is Odyssey's own. */
  readonly basis: 'odyssey-own-design';
}

export interface CapacityPlan {
  readonly input: { readonly users: number; readonly requestsPerUserPerDay: number; readonly peakFactor: number; readonly bytesPerRequest: number };
  /** Must equal estimate(input) — checked. */
  readonly expected: { readonly averageRps: number; readonly peakRps: number };
  readonly assumptions: ReadonlyArray<string>;
  /** Further back-of-the-envelope lines, in words, derived from the numbers above. */
  readonly derived: ReadonlyArray<string>;
}

export interface Experiment {
  readonly name: string;
  readonly what: string;
  readonly design: Design;
  /** What analyse(design) must show — checked. */
  readonly expect: { readonly bottleneck: string; readonly saturated: boolean };
  readonly lesson: string;
}

export interface InterviewPrompt {
  readonly id: string;
  readonly source: { readonly label: string; readonly title: string };
  readonly credit: InterviewCredit;
  /** 1 */ readonly statement: string;
  /** 2 */ readonly functional: ReadonlyArray<string>;
  /** 3 */ readonly nonFunctional: ReadonlyArray<string>;
  /** 4 */ readonly clarifying: ReadonlyArray<{ readonly question: string; readonly assumption: string }>;
  /** 5 */ readonly capacity: CapacityPlan;
  /** 6 */ readonly api: ReadonlyArray<{ readonly method: string; readonly path: string; readonly purpose: string }>;
  /** 7 */ readonly dataModel: ReadonlyArray<{ readonly entity: string; readonly fields: ReadonlyArray<string>; readonly store: string; readonly why: string }>;
  /** 8 — the starter architecture, runnable in the studio’s model. */ readonly architecture: Design;
  /** 9 — one entry per component id in `architecture`. */ readonly components: ReadonlyArray<{ readonly id: string; readonly responsibility: string }>;
  /** 10 */ readonly deepDives: ReadonlyArray<{ readonly topic: string; readonly design: string; readonly tradeoff: string }>;
  /** 11 */ readonly flows: ReadonlyArray<{ readonly name: string; readonly steps: ReadonlyArray<string> }>;
  /** 12 */ readonly scaling: ReadonlyArray<string>;
  /** 13 */ readonly reliability: ReadonlyArray<{ readonly failure: string; readonly handling: string }>;
  /** 14 */ readonly security: ReadonlyArray<string>;
  /** 15 */ readonly tradeoffs: ReadonlyArray<{ readonly decision: string; readonly chose: string; readonly gaveUp: string }>;
  /** 16 */ readonly alternatives: ReadonlyArray<{ readonly name: string; readonly tradeoff: string }>;
  /** 17 */ readonly evolution: ReadonlyArray<{ readonly change: string; readonly response: string }>;
  /** 18 */ readonly rubric: ReadonlyArray<{ readonly dimension: string; readonly weak: string; readonly solid: string; readonly strong: string }>;
  readonly experiments: ReadonlyArray<Experiment>;
  readonly exercises: ReadonlyArray<{ readonly task: string; readonly hint: string; readonly check: string }>;
}

/** Small builders so designs stay readable. */
export const c = (id: string, kind: ComponentKind, label: string, replicas: number, serviceMs: number, hitRate?: number): Component =>
  hitRate === undefined ? { id, kind, label, replicas, serviceMs } : { id, kind, label, replicas, serviceMs, hitRate };

export const l = (from: string, to: string, share?: number): Link => (share === undefined ? { from, to } : { from, to, share });

/**
 * An asynchronous hand-off: a queue to its consumers. The request ends at the queue; the
 * consumers' work is counted as load and backlog, not as request latency.
 */
export const q = (from: string, to: string, share?: number): Link => ({ ...l(from, to, share), async: true });

/** Returns a copy of `d` with some fields or components changed — used for experiments. */
export function vary(d: Design, change: { arrivalRate?: number; components?: Readonly<Record<string, Partial<Component>>>; links?: ReadonlyArray<Link> }): Design {
  return {
    entry: d.entry,
    arrivalRate: change.arrivalRate ?? d.arrivalRate,
    components: d.components.map((x) => ({ ...x, ...(change.components?.[x.id] ?? {}) })),
    links: change.links ?? d.links,
  };
}

export function interviewCredit(label: string, title: string, links: ReadonlyArray<InterviewLink>): InterviewCredit {
  return {
    text: `Interview prompt ${label}, "${title}", from the System Design Practice Checklist supplied by the owner (labelled TakeUForward), which gives the title only. The requirements, numbers, architecture and explanations here are Odyssey's own. The links are free write-ups on the same prompt that a web search returned on 2026-12-07; they are offered for comparison, were not opened by a person, and nothing was copied from them.`,
    links,
    opened: false,
    basis: 'odyssey-own-design',
  };
}
