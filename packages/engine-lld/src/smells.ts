/**
 * L-4: structural facts about the learner's own classes, each with the reason it matters.
 *
 * These are counts read from the code (and, when given, from a real run), never a score. Each
 * finding states what was counted and the threshold used, and ends with a question rather than a
 * verdict: a large class or a type check can be the right choice, and only the learner and a
 * reviewer can say. Thresholds are stated in `DEFAULT_THRESHOLDS` and can be changed.
 *
 * `review()` in design.ts adds the facts computable from the model alone (concerns per class,
 * concrete dependencies, unsupported methods, cycles); `fromCode()` builds that model from code.
 */

import { review, type Principle } from './design.js';
import { fromCode, type CodeClass, type FromCodeOptions, type RunCall } from './fromCode.js';

export interface Thresholds {
  /** A class with more public methods than this is reported as large. */
  readonly methods: number;
  /** A class with more fields than this is reported as large. */
  readonly fields: number;
  /** A class that uses more of your other classes than this is reported as highly coupled. */
  readonly fanOut: number;
  /** Type checks in one class at or above this count are reported. */
  readonly typeChecks: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { methods: 12, fields: 10, fanOut: 5, typeChecks: 2 };

export interface StructuralFinding {
  readonly principle: Principle | 'coupling' | 'size';
  readonly className: string;
  /** The line that shows it, when one line does. */
  readonly line: number | null;
  /** What was counted, with the numbers. */
  readonly observed: string;
  /** Why it can matter, ending in a question. */
  readonly consider: string;
}

export interface StructuralReport {
  readonly findings: ReadonlyArray<StructuralFinding>;
  /** Per class: the counts the findings came from, so the learner can check them. */
  readonly metrics: ReadonlyArray<{
    readonly className: string;
    readonly methods: number;
    readonly fields: number;
    readonly cohesionGroups: number;
    readonly fanOut: number;
    readonly fanIn: number;
    readonly typeChecks: number;
  }>;
  readonly thresholds: Thresholds;
  readonly provenance: 'derived';
}

/** Every structural fact Odyssey computes about the learner's classes. */
export function structuralReview(classes: ReadonlyArray<CodeClass>, options: FromCodeOptions & { readonly calls?: ReadonlyArray<RunCall>; readonly thresholds?: Partial<Thresholds> } = {}): StructuralReport {
  const t: Thresholds = { ...DEFAULT_THRESHOLDS, ...options.thresholds };
  const { diagram, model } = fromCode(classes, options);
  const known = new Set(classes.map((c) => c.name));
  const findings: StructuralFinding[] = [];

  // Coupling from the diagram (code and run edges) plus calls a run saw.
  const uses = new Map<string, Set<string>>();
  const add = (from: string, to: string): void => {
    if (from === to || !known.has(from) || !known.has(to)) return;
    const s = uses.get(from) ?? new Set<string>();
    s.add(to);
    uses.set(from, s);
  };
  for (const e of diagram.edges) if (e.kind !== 'extends' && e.kind !== 'implements') add(e.from, e.to);
  for (const c of options.calls ?? []) add(c.from, c.to);

  const groupsOf = (name: string): number => new Set((diagram.nodes.find((n) => n.name === name)?.methods ?? []).filter((m) => m.kind !== 'constructor').map((m) => m.concern)).size;

  const metrics = classes.map((c) => ({
    className: c.name,
    methods: c.methods.filter((m) => m.kind !== 'constructor' && m.isPrivate !== true).length,
    fields: c.fields.length,
    cohesionGroups: groupsOf(c.name),
    fanOut: uses.get(c.name)?.size ?? 0,
    fanIn: [...uses.values()].filter((s) => s.has(c.name)).length,
    typeChecks: c.methods.reduce((n, m) => n + (m.typeChecks?.length ?? 0), 0),
  }));

  for (const c of classes) {
    const m = metrics.find((x) => x.className === c.name);
    if (m === undefined) continue;
    if (m.methods > t.methods || m.fields > t.fields)
      findings.push({
        principle: 'size',
        className: c.name,
        line: c.line,
        observed: `${c.name} has ${String(m.methods)} public methods and ${String(m.fields)} fields (thresholds ${String(t.methods)} and ${String(t.fields)}), in ${String(m.cohesionGroups)} group(s) of methods that share fields.`,
        consider: 'A class this size usually has more than one reason to change. Do its method groups describe separate jobs that could each be a class of its own?',
      });
    if (m.fanOut > t.fanOut)
      findings.push({
        principle: 'coupling',
        className: c.name,
        line: c.line,
        observed: `${c.name} uses ${String(m.fanOut)} of your other classes (${[...(uses.get(c.name) ?? [])].sort().join(', ')}); threshold ${String(t.fanOut)}.`,
        consider: 'Every class it uses is one more change that can reach it. Could some of that work move to the classes it talks to, or behind one smaller interface?',
      });
    const checks = c.methods.flatMap((x) => (x.typeChecks ?? []).map((k) => ({ ...k, method: x.name })));
    if (checks.length >= t.typeChecks)
      findings.push({
        principle: 'open-closed',
        className: c.name,
        line: checks[0]?.line ?? null,
        observed: `${c.name} checks what kind of object it has ${String(checks.length)} times (${checks.map((k) => `line ${String(k.line)}: ${k.text}`).join('; ')}).`,
        consider: 'Each new kind means finding and editing every one of these checks. Could each kind carry its own behaviour, so adding one means adding a class instead?',
      });
    // Creating a collaborator that has alternatives, instead of being handed one.
    const ctor = c.methods.find((x) => x.kind === 'constructor');
    for (const f of c.fields) {
      if (!f.newOf || !known.has(f.newOf)) continue;
      const handedIn = (ctor?.stores ?? []).some((s) => s.field === f.name);
      if (handedIn) continue;
      const target = classes.find((k) => k.name === f.newOf);
      // Alternatives: classes that share its parent or one of its interfaces, or extend or implement it.
      const ups = (k: CodeClass): string[] => [...(k.parent !== null ? [k.parent] : []), ...(k.interfaces ?? [])];
      const siblings = classes.filter((k) => k.name !== f.newOf && target !== undefined && (ups(k).some((u) => ups(target).includes(u)) || ups(k).includes(f.newOf ?? '')));
      if (siblings.length === 0) continue;
      findings.push({
        principle: 'dependency-inversion',
        className: c.name,
        line: f.line,
        observed: `${c.name} creates its own ${f.newOf} in ${f.name}, although ${siblings.map((k) => k.name).join(', ')} could stand in its place.`,
        consider: 'A class that creates its collaborator is tied to that one choice. Would handing it in (through the constructor) let you swap it, or test the class with a stand-in?',
      });
    }
  }

  // The facts review() computes from the model: concerns, concrete dependencies, unsupported methods, cycles.
  const fromModel = review(model);
  for (const f of fromModel.findings) {
    // Concrete-dependency and single-responsibility facts are covered above with code lines when
    // they come from code; keep review()'s versions only for what is not already reported.
    if (f.principle === 'dependency-inversion' && findings.some((x) => x.principle === 'dependency-inversion' && x.className === f.typeId)) continue;
    findings.push({ principle: f.principle, className: f.typeId, line: classes.find((c) => c.name === f.typeId)?.line ?? null, observed: f.observed, consider: f.consider });
  }

  return { findings, metrics, thresholds: t, provenance: 'derived' };
}
