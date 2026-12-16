/**
 * A class model, and checks computed from it.
 *
 * The honesty problem in a design studio is different from the other engines'. There is no
 * execution to measure, and "is this a good design" has no measurable answer — so a studio
 * that scored designs would be inventing authority it does not have.
 *
 * What *is* computable is a set of **structural facts**: how many responsibilities a class
 * declares, how many other types it depends on, whether a dependency points at an interface or
 * a concrete class, whether an implementor leaves methods unsupported, whether the graph has a
 * cycle. Those are counted, not judged.
 *
 * So every finding here is `derived` — a consequence of the model the learner built — and each
 * one states the structural fact it came from. None of them says a design is wrong. Several
 * name a principle, because naming it is how a learner learns to look for it, and every one
 * says what the model shows rather than what the author believes.
 */

export type Visibility = 'public' | 'private';

export interface Method {
  readonly name: string;
  /** The concern this method serves. Two concerns in one class is what SRP is about. */
  readonly concern: string;
  readonly visibility: Visibility;
  /** True when an implementor cannot honour it — the Liskov smell, made structural. */
  readonly unsupported?: boolean;
}

export interface Field {
  readonly name: string;
  /** Another type's id, when this field holds one. */
  readonly type: string | null;
}

export type TypeKind = 'class' | 'interface' | 'abstract';

export interface DesignType {
  readonly id: string;
  readonly name: string;
  readonly kind: TypeKind;
  readonly methods: ReadonlyArray<Method>;
  readonly fields: ReadonlyArray<Field>;
  /** Ids of types this one extends or implements. */
  readonly parents: ReadonlyArray<string>;
}

export interface DesignModel {
  readonly types: ReadonlyArray<DesignType>;
}

export type Principle =
  | 'single-responsibility'
  | 'open-closed'
  | 'liskov'
  | 'interface-segregation'
  | 'dependency-inversion'
  | 'structure';

export interface Finding {
  readonly principle: Principle;
  readonly typeId: string;
  /** The structural fact, stated as a count or a relationship. */
  readonly observed: string;
  /** What it may mean. Phrased as a question or a possibility, never as a verdict. */
  readonly consider: string;
}

export interface Review {
  readonly findings: ReadonlyArray<Finding>;
  /** Counts the learner can check against the diagram themselves. */
  readonly metrics: ReadonlyArray<{
    readonly typeId: string;
    readonly name: string;
    readonly methods: number;
    readonly concerns: number;
    readonly dependsOn: number;
    readonly dependsOnConcrete: number;
  }>;
  readonly cycles: ReadonlyArray<ReadonlyArray<string>>;
}

export const PRINCIPLE_NAMES: Readonly<Record<Principle, string>> = {
  'single-responsibility': 'Single responsibility',
  'open-closed': 'Open/closed',
  liskov: 'Liskov substitution',
  'interface-segregation': 'Interface segregation',
  'dependency-inversion': 'Dependency inversion',
  structure: 'Structure',
};

/** Types this one holds a reference to, through its fields. */
function dependencies(type: DesignType): ReadonlyArray<string> {
  return [...new Set(type.fields.map((f) => f.type).filter((t): t is string => t !== null))];
}

/**
 * Find every cycle in the dependency graph.
 *
 * A cycle is a structural fact and not a matter of opinion: two types that each need the other
 * cannot be understood, tested or changed separately, whatever the design intends.
 */
export function findCycles(model: DesignModel): ReadonlyArray<ReadonlyArray<string>> {
  const byId = new Map(model.types.map((t) => [t.id, t]));
  const cycles: string[][] = [];
  const seen = new Set<string>();

  const walk = (id: string, path: string[]): void => {
    const at = path.indexOf(id);
    if (at !== -1) {
      const cycle = path.slice(at);
      // One entry per cycle, whichever node it was found from.
      const key = [...cycle].sort((a, b) => a.localeCompare(b)).join('>');
      if (!seen.has(key)) {
        seen.add(key);
        cycles.push(cycle);
      }
      return;
    }
    const type = byId.get(id);
    if (type === undefined || path.length > 12) return;
    for (const next of [...dependencies(type), ...type.parents]) {
      walk(next, [...path, id]);
    }
  };

  for (const t of model.types) walk(t.id, []);
  return cycles;
}

export function review(model: DesignModel): Review {
  const byId = new Map(model.types.map((t) => [t.id, t]));
  const findings: Finding[] = [];

  const metrics = model.types.map((t) => {
    const deps = dependencies(t);
    const concrete = deps.filter((d) => byId.get(d)?.kind === 'class');
    return {
      typeId: t.id,
      name: t.name,
      methods: t.methods.length,
      concerns: new Set(t.methods.map((m) => m.concern)).size,
      dependsOn: deps.length,
      dependsOnConcrete: concrete.length,
    };
  });

  for (const t of model.types) {
    const deps = dependencies(t);
    const concerns = [...new Set(t.methods.map((m) => m.concern))];
    const publicMethods = t.methods.filter((m) => m.visibility === 'public');

    if (concerns.length > 1 && t.kind === 'class') {
      findings.push({
        principle: 'single-responsibility',
        typeId: t.id,
        observed: `${t.name} has methods serving ${String(concerns.length)} different concerns: ${concerns.join(', ')}.`,
        consider:
          'A class with two concerns has two reasons to change, and a change to either risks the other. Would splitting it leave two things each easy to describe in a sentence?',
      });
    }

    const concrete = deps.filter((d) => byId.get(d)?.kind === 'class');
    if (concrete.length > 0) {
      findings.push({
        principle: 'dependency-inversion',
        typeId: t.id,
        observed: `${t.name} holds ${concrete.map((d) => byId.get(d)?.name ?? d).join(', ')} directly, and ${concrete.length === 1 ? 'that is a concrete class' : 'those are concrete classes'}.`,
        consider:
          'Depending on a concrete type fixes the choice at compile time: it cannot be swapped for a test double or a second implementation. Would an interface here cost anything you need?',
      });
    }

    const unsupported = t.methods.filter((m) => m.unsupported === true);
    if (unsupported.length > 0) {
      findings.push({
        principle: 'liskov',
        typeId: t.id,
        observed: `${t.name} declares ${unsupported.map((m) => m.name).join(', ')} unsupported, while inheriting ${t.parents.length > 0 ? (byId.get(t.parents[0] ?? '')?.name ?? 'a parent') : 'a parent'}.`,
        consider:
          'If a subtype cannot do what its parent promises, code holding the parent type will break on it. Is this really a kind of its parent, or does it merely share some of its data?',
      });
    }

    if (t.kind === 'interface' && publicMethods.length > 4) {
      const implementors = model.types.filter((o) => o.parents.includes(t.id));
      const partial = implementors.filter((o) => o.methods.some((m) => m.unsupported === true));
      findings.push({
        principle: 'interface-segregation',
        typeId: t.id,
        observed: `${t.name} declares ${String(publicMethods.length)} methods${partial.length > 0 ? `, and ${String(partial.length)} implementor(s) leave some unsupported` : ''}.`,
        consider:
          'An interface forces every implementor to carry all of it. Do all of its users need all of it, or are there two smaller interfaces here?',
      });
    }

    // A long switch on a type code is the classic open/closed smell, and it shows up
    // structurally as one class holding many sibling concretes.
    if (t.kind === 'class' && concrete.length >= 3) {
      findings.push({
        principle: 'open-closed',
        typeId: t.id,
        observed: `${t.name} names ${String(concrete.length)} concrete collaborators.`,
        consider:
          'Adding a new kind of collaborator means editing this class. If they share a shape, an interface would let you add one without reopening it.',
      });
    }
  }

  const cycles = findCycles(model);
  for (const cycle of cycles) {
    findings.push({
      principle: 'structure',
      typeId: cycle[0] ?? '',
      observed: `A dependency cycle: ${cycle.map((id) => byId.get(id)?.name ?? id).join(' → ')} → ${byId.get(cycle[0] ?? '')?.name ?? ''}.`,
      consider:
        'Neither type can be understood, tested or changed without the other. Which direction is the one the design actually needs? The other usually becomes an interface or an event.',
    });
  }

  return { findings, metrics, cycles };
}

/**
 * Render the model as code, so the diagram and the code cannot say different things.
 *
 * `phase0.5/02-module-architecture.md` lists *diagram↔code consistency* as M05's open risk. The
 * answer taken here is to make the diagram the only source and generate the code from it, so
 * there is nothing to drift.
 */
export function toCode(model: DesignModel): string {
  const byId = new Map(model.types.map((t) => [t.id, t]));
  const out: string[] = [];
  for (const t of model.types) {
    const parents =
      t.parents.length === 0
        ? ''
        : ` extends ${t.parents.map((p) => byId.get(p)?.name ?? p).join(', ')}`;
    out.push(`${t.kind} ${t.name}${parents} {`);
    for (const f of t.fields) {
      out.push(`  ${f.name}: ${f.type === null ? 'value' : (byId.get(f.type)?.name ?? f.type)}`);
    }
    for (const m of t.methods) {
      const mark = m.unsupported === true ? '  // unsupported by this type' : '';
      out.push(`  ${m.visibility === 'private' ? '-' : '+'} ${m.name}()${mark}`);
    }
    out.push('}');
    out.push('');
  }
  return out.join('\n').trimEnd();
}
