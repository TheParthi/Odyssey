import type { DesignModel } from '../design.js';

/**
 * The shape of one problem in the Low-Level Design problem bank.
 *
 * Each problem is a worked object-oriented design that really runs. The reference classes live
 * in the problem's own file. `simulate` drives them through a script of operations, and the
 * cases pin what that script must produce. The class diagram (`model`) is the same design
 * expressed as a DesignModel, so the studio's structural review (`review()`) can be run on the
 * reference exactly as it runs on a learner's model.
 *
 * Nothing here grades a design. The prose is curated, the outputs come from running the code,
 * and the review findings are structural facts. Whether a design is good is still a human
 * judgement, and the rubric is written for a human reviewer.
 *
 * The parts the LLD brief asks every problem to have (requirements, clarifying questions,
 * entities, responsibilities, relationships, UML, patterns and why, implementation, tests, edge
 * cases, extensions, alternatives, trade-offs, hints, rubric, requirement-change exercises) map
 * onto the fields below. `bank.conformance.test.ts` fails if any of them is missing or empty.
 */

/** A line of the reference implementation, explained. */
export interface CodeLine {
  /** Text that must appear, in this order, in the problem's own source file (checked by test). */
  readonly src: string;
  readonly what: string;
  readonly why: string;
  readonly how: string;
  readonly alternative?: string;
}

/** `failure`: a case where the design has to refuse or recover (sold out, insufficient funds…). */
export type CaseKind = 'example' | 'edge' | 'failure';

export interface Case<I, O> {
  readonly name: string;
  readonly kind: CaseKind;
  readonly input: I;
  readonly expected: O;
  readonly why: string;
}

export type Competency = 'conceptual' | 'predictive' | 'applicative' | 'diagnostic' | 'independent' | 'transfer';

export interface Question {
  readonly competency: Competency;
  readonly prompt: string;
  readonly options?: ReadonlyArray<string>;
  /** Index into `options`, or a model answer for written questions (a human reviews those). */
  readonly answer: number | string;
  readonly why: string;
}

export type RelationKind = 'association' | 'aggregation' | 'composition' | 'inheritance' | 'realization' | 'dependency';

export interface Relationship {
  /** Names from `entities`. */
  readonly from: string;
  readonly to: string;
  readonly kind: RelationKind;
  /** e.g. "1 → 0..*". Empty for inheritance and realization. */
  readonly multiplicity: string;
  readonly why: string;
}

export interface LldCredit {
  readonly text: string;
  /** Only links the source collection recorded as exact matches on free pages. */
  readonly links: ReadonlyArray<{ readonly label: string; readonly url: string }>;
  /** No linked page has been read by a person for this problem. */
  readonly opened: false;
  /** The title comes from the list; everything else is Odyssey's own design. */
  readonly basis: 'odyssey-own-design';
}

export interface LldSource {
  /** Position in the LLD catalogue: 1–34 the owner's list, 35–47 the public extras. */
  readonly number: number;
  readonly title: string;
  /** The owner's list uses Beginner/Intermediate/Advanced; the public extras keep the list's Easy/Medium/Hard. */
  readonly level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Easy' | 'Medium' | 'Hard';
  readonly origin: 'owner-brief' | 'added-from-public-list';
}

export interface LldProblem<I = unknown, O = unknown> {
  /** `lld-NN`, NN being `source.number` with two digits. */
  readonly id: string;
  readonly source: LldSource;
  readonly credit: LldCredit;
  readonly statement: string;
  readonly functional: ReadonlyArray<string>;
  readonly nonFunctional: ReadonlyArray<string>;
  readonly clarifying: ReadonlyArray<{ readonly question: string; readonly assumption: string }>;
  /** Entities and their single responsibility, one sentence each. */
  readonly entities: ReadonlyArray<{ readonly name: string; readonly responsibility: string }>;
  readonly relationships: ReadonlyArray<Relationship>;
  /** The reference class diagram. Type names match `entities`. */
  readonly model: DesignModel;
  readonly patterns: ReadonlyArray<{ readonly name: string; readonly where: string; readonly why: string }>;
  /** Runs the reference classes through a script and returns what they produced. */
  readonly simulate: (input: I) => O;
  readonly code: ReadonlyArray<CodeLine>;
  /** The script the page opens with. */
  readonly sample: I;
  readonly cases: ReadonlyArray<Case<I, O>>;
  /** Scripts the design must refuse, with part of the message it gives. */
  readonly invalid: ReadonlyArray<{ readonly name: string; readonly input: I; readonly error: string; readonly why: string }>;
  readonly edgeCases: ReadonlyArray<string>;
  readonly extensions: ReadonlyArray<string>;
  readonly alternatives: ReadonlyArray<{ readonly name: string; readonly tradeoff: string }>;
  readonly tradeoffs: ReadonlyArray<{ readonly decision: string; readonly chose: string; readonly gaveUp: string }>;
  /** Weakest first. */
  readonly hints: ReadonlyArray<string>;
  readonly rubric: ReadonlyArray<{ readonly dimension: string; readonly weak: string; readonly solid: string; readonly strong: string }>;
  /** §12 requirement-change exercises: a new requirement, what it touches, a good response. */
  readonly requirementChanges: ReadonlyArray<{ readonly change: string; readonly impact: string; readonly response: string }>;
  readonly assessment: ReadonlyArray<Question>;
}

const OWN =
  "Odyssey's requirements, class design, code, cases and explanations are its own; the linked pages cover a problem with the same name, and none of their text or code is copied.";

/** Credit line for a problem. Links must be exact, free resources from lld-rows.json. */
export function lldCredit(source: LldSource, links: ReadonlyArray<{ label: string; url: string }>): LldCredit {
  const where =
    source.origin === 'owner-brief'
      ? `from the owner's LLD brief (§5, ${source.level} list)`
      : 'added from the public awesome-low-level-design problem list (not in the owner’s 34)';
  return {
    text: `Problem ${String(source.number)}, "${source.title}", ${where}. ${OWN}`,
    links,
    opened: false,
    basis: 'odyssey-own-design',
  };
}

/** Builds DesignModel types tersely. `m` lists methods as "name:concern" (prefix "-" for private). */
export function t(
  id: string,
  name: string,
  kind: 'class' | 'interface' | 'abstract',
  methods: ReadonlyArray<string>,
  fields: ReadonlyArray<readonly [string, string | null]> = [],
  parents: ReadonlyArray<string> = [],
) {
  return {
    id,
    name,
    kind,
    parents,
    fields: fields.map(([n, ty]) => ({ name: n, type: ty })),
    methods: methods.map((s) => {
      const priv = s.startsWith('-');
      const [n = '', concern = ''] = (priv ? s.slice(1) : s).split(':');
      return { name: n, concern, visibility: priv ? ('private' as const) : ('public' as const) };
    }),
  };
}
