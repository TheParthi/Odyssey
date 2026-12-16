/**
 * LLD-1: the learner's own code, drawn as a class diagram and turned into a `DesignModel`.
 *
 * This file does not parse anything. A language's extractor (today `@odyssey/learner-js`'s
 * `extractClasses` for JavaScript; later Java or C++) reads the learner's source and hands over
 * the classes it found in the `CodeClass` shape below. Keeping the parse outside means the same
 * diagram, review and pattern checks serve every language the studio adds.
 *
 * Honesty rules, kept by construction:
 * - An edge exists only when the code shows it (with its line) or a real run observed it (with
 *   the field it was found in). Nothing is inferred from names.
 * - A name that is not a class in the learner's code (Map, Error, a typo) is never drawn as a
 *   node; it is listed under `external` so the learner can see it was noticed.
 * - Cohesion groups come from which fields each method touches, a count anyone can redo by
 *   hand. The learner may relabel them; the label is theirs, the grouping is computed.
 */

import type { DesignModel, DesignType, Field, Method, TypeKind } from './design.js';

/** A method as an extractor reports it. Optional facts are simply not used when absent. */
export interface CodeMethod {
  readonly name: string;
  readonly line: number;
  readonly kind: 'constructor' | 'method' | 'get' | 'set';
  readonly isStatic?: boolean;
  readonly isPrivate?: boolean;
  /** Fields of the instance this method reads or writes. */
  readonly fieldsUsed?: ReadonlyArray<string>;
  /** True when the body does nothing but throw: abstract in a base, unsupported in a subclass. */
  readonly throwsOnly?: boolean;
  /** Declared abstract by the language (Java `abstract`, C++ pure virtual). */
  readonly isAbstract?: boolean;
  /** Parameter names. */
  readonly params?: ReadonlyArray<string>;
  /**
   * Calls this method makes on objects its class holds: `this.f.m()` is { via: 'field', field: f };
   * a call on each item of a held collection (`for (const x of this.f) x.m()`, `this.f.forEach`)
   * is { via: 'each', field: f } (method '()' when the item itself is called); a call on an item
   * looked up in a held map (`this.f.get(k).m()`, `this.f[k].m()`) is { via: 'lookup', field: f };
   * a call on the object itself (`this.m()`) is { via: 'self', field: '' }; a call through a field
   * of another object (`x.f.m()`) is { via: 'member', field: f }. In languages with declared types,
   * a call on a parameter or local variable is { via: 'typed', field: its name, declaredType }. `guarded` is true when the call sits inside an if, a ternary,
   * a logical operator or a loop that can stop early.
   */
  readonly calls?: ReadonlyArray<{
    readonly via: 'field' | 'each' | 'lookup' | 'self' | 'member' | 'typed';
    readonly field: string;
    readonly method: string;
    readonly line: number;
    readonly guarded: boolean;
    /** For 'typed': the variable's declared type, as written. */
    readonly declaredType?: string;
    /** For 'each': the walk can end early (find/some, or a return/break in the loop). */
    readonly stops?: boolean;
  }>;
  /** Classes constructed by this method, with the line of each `new`. */
  readonly creates?: ReadonlyArray<{ readonly name: string; readonly line: number; readonly returned: boolean }>;
  /** Fields set straight from a parameter (`this.f = p`): a collaborator handed in, not created. */
  readonly stores?: ReadonlyArray<{ readonly field: string; readonly param: string; readonly line: number }>;
  /** Fields of `this` assigned here. */
  readonly writes?: ReadonlyArray<string>;
  /** Fields assigned on a parameter (`m.state = …`): how one object changes another's state. */
  readonly paramWrites?: ReadonlyArray<{ readonly param: string; readonly field: string; readonly line: number }>;
  /** A parameter stored into a held collection (`this.f.push(p)`, `.add(p)`, `.set(k, p)`). */
  readonly collects?: ReadonlyArray<{ readonly field: string; readonly param: string; readonly line: number; readonly onThis?: boolean }>;
  /** A held collection filled with new objects of the learner's classes here (`this.f = [new A()]`). */
  readonly builds?: ReadonlyArray<{ readonly field: string; readonly classes: ReadonlyArray<string>; readonly line: number }>;
  /** A loop that follows a chain of objects: `x = x.f`. */
  readonly follows?: ReadonlyArray<{ readonly field: string; readonly line: number }>;
  /** Type tests made here: `instanceof`, or comparing a `.type` / `.kind` field with a literal. */
  readonly typeChecks?: ReadonlyArray<{ readonly line: number; readonly text: string }>;
}

export interface CodeField {
  readonly name: string;
  readonly line: number;
  readonly isPrivate?: boolean;
  /** The class constructed into this field (`this.x = new X()`), when the code shows one. */
  readonly newOf?: string | null;
  /** The declared type, in languages that have one (Java, C++). */
  readonly declaredType?: string | null;
}

export interface CodeClass {
  readonly name: string;
  readonly line: number;
  readonly parent: string | null;
  /** Implemented interfaces (Java). */
  readonly interfaces?: ReadonlyArray<string>;
  readonly isInterface?: boolean;
  readonly isAbstract?: boolean;
  readonly methods: ReadonlyArray<CodeMethod>;
  readonly fields: ReadonlyArray<CodeField>;
  /** Classes this class constructs anywhere in its body. */
  readonly creates?: ReadonlyArray<string>;
  /** A static field of the class that holds an instance of the class itself (an instance guard). */
  readonly staticSelf?: { readonly field: string; readonly line: number } | null;
}

/** A field-to-instance reference seen in a real run (learner-js `observeGraph`). */
export interface RunEdge {
  readonly from: string;
  readonly to: string;
  readonly field: string;
  readonly many: boolean;
}

/** Outside any class: a table of creators, e.g. `{ car: () => new Car(), bike: () => new Bike() }`. */
export interface CreatorMap {
  readonly name: string;
  readonly line: number;
  readonly makes: ReadonlyArray<string>;
}

/** A call one object of the learner's made on another's method, seen in a real run. */
export interface RunCall {
  readonly from: string;
  readonly to: string;
  readonly method: string;
  readonly count: number;
}

export type EdgeKind = 'extends' | 'implements' | 'has' | 'creates';

export interface DiagramEdge {
  readonly from: string;
  readonly to: string;
  readonly kind: EdgeKind;
  /** The source line that shows this edge, or null when only a run showed it. */
  readonly line: number | null;
  /** The field that holds the reference (has-edges). */
  readonly field?: string;
  /** True when a run found the reference (has-edges). */
  readonly seenAtRun: boolean;
  /** True when a run found it inside a collection: one-to-many. */
  readonly many: boolean;
}

export interface DiagramMember {
  readonly name: string;
  readonly line: number;
  readonly isPrivate: boolean;
}

export interface DiagramNode {
  readonly id: string;
  readonly name: string;
  readonly kind: TypeKind;
  readonly line: number;
  readonly fields: ReadonlyArray<DiagramMember & { readonly holds: string | null }>;
  readonly methods: ReadonlyArray<DiagramMember & { readonly kind: CodeMethod['kind']; readonly isStatic: boolean; readonly isAbstract: boolean; readonly concern: string }>;
}

export interface ClassDiagram {
  readonly nodes: ReadonlyArray<DiagramNode>;
  readonly edges: ReadonlyArray<DiagramEdge>;
  /** Names the code extends, holds or constructs that are not classes in the learner's code. */
  readonly external: ReadonlyArray<{ readonly name: string; readonly usedBy: string; readonly line: number | null }>;
  /** Classes declared twice; the first declaration is drawn. */
  readonly duplicates: ReadonlyArray<{ readonly name: string; readonly line: number }>;
}

export interface FromCodeOptions {
  /** References observed in a run; when given, `runComplete` says whether the walk finished. */
  readonly observed?: ReadonlyArray<RunEdge>;
  readonly runComplete?: boolean;
  /** The learner's own labels for cohesion groups: method key `Class.method` → label. */
  readonly concerns?: Readonly<Record<string, string>>;
}

export interface FromCode {
  readonly diagram: ClassDiagram;
  readonly model: DesignModel;
  /** Diagram and model are read from the code: `derived`; run edges are `real`. */
  readonly provenance: 'derived';
  /** What the diagram can and cannot show, in words, for the studio to display. */
  readonly notes: ReadonlyArray<string>;
}

const NO_FIELDS = 'uses no fields';

/**
 * Cohesion groups: two methods are in one group when they touch a common field, directly or
 * through a chain of methods (the LCOM4 rule). Constructors are left out because they touch
 * every field by design. Methods that touch no field form one group of their own.
 */
export function cohesionGroups(methods: ReadonlyArray<CodeMethod>): ReadonlyMap<string, string> {
  const ms = methods.filter((m) => m.kind !== 'constructor');
  const parent = ms.map((_, i) => i);
  const find = (i: number): number => {
    let r = i;
    while (parent[r] !== r) r = parent[r] ?? r;
    return r;
  };
  const owner = new Map<string, number>();
  ms.forEach((m, i) => {
    for (const f of m.fieldsUsed ?? []) {
      const had = owner.get(f);
      if (had === undefined) owner.set(f, i);
      else parent[find(i)] = find(had);
    }
  });
  const fieldsOf = new Map<number, Set<string>>();
  ms.forEach((m, i) => {
    const r = find(i);
    const s = fieldsOf.get(r) ?? new Set<string>();
    for (const f of m.fieldsUsed ?? []) s.add(f);
    fieldsOf.set(r, s);
  });
  const out = new Map<string, string>();
  ms.forEach((m, i) => {
    const fs = [...(fieldsOf.get(find(i)) ?? [])].sort();
    out.set(m.name, fs.length === 0 ? NO_FIELDS : `fields ${fs.join(', ')}`);
  });
  return out;
}

/** Build the diagram and the reviewable model from the classes an extractor found. */
export function fromCode(classes: ReadonlyArray<CodeClass>, options: FromCodeOptions = {}): FromCode {
  const first = new Map<string, CodeClass>();
  const duplicates: Array<{ name: string; line: number }> = [];
  for (const c of classes) {
    if (first.has(c.name)) duplicates.push({ name: c.name, line: c.line });
    else first.set(c.name, c);
  }
  const known = (n: string | null | undefined): n is string => n !== null && n !== undefined && first.has(n);
  const all = [...first.values()];

  const external: Array<{ name: string; usedBy: string; line: number | null }> = [];
  const noteExternal = (name: string, usedBy: string, line: number | null): void => {
    if (!external.some((e) => e.name === name && e.usedBy === usedBy)) external.push({ name, usedBy, line });
  };

  const kindOf = (c: CodeClass): TypeKind => {
    if (c.isInterface === true) return 'interface';
    if (c.isAbstract === true) return 'abstract';
    const hasParentWith = (name: string): boolean => {
      let p = c.parent;
      const seen = new Set<string>();
      while (known(p) && !seen.has(p)) {
        seen.add(p);
        const pc = first.get(p);
        if (pc?.methods.some((m) => m.name === name) === true) return true;
        p = pc?.parent ?? null;
      }
      return false;
    };
    // A method that only throws and is not overriding a parent's method is an abstract slot.
    return c.methods.some((m) => m.kind !== 'constructor' && (m.isAbstract === true || (m.throwsOnly === true && !hasParentWith(m.name)))) ? 'abstract' : 'class';
  };

  /** True when an ancestor declares `name`: a throw-only override then leaves it unsupported. */
  const overrides = (c: CodeClass, name: string): boolean => {
    let p = c.parent;
    const seen = new Set<string>();
    while (known(p) && !seen.has(p)) {
      seen.add(p);
      const pc = first.get(p);
      if (pc?.methods.some((m) => m.name === name) === true) return true;
      p = pc?.parent ?? null;
    }
    return false;
  };

  const edges: DiagramEdge[] = [];
  const nodes: DiagramNode[] = [];
  const types: DesignType[] = [];

  for (const c of all) {
    const parents: string[] = [];
    if (c.parent !== null) {
      if (known(c.parent)) {
        parents.push(c.parent);
        edges.push({ from: c.name, to: c.parent, kind: 'extends', line: c.line, seenAtRun: false, many: false });
      } else noteExternal(c.parent, c.name, c.line);
    }
    for (const i of c.interfaces ?? []) {
      if (known(i)) {
        parents.push(i);
        edges.push({ from: c.name, to: i, kind: 'implements', line: c.line, seenAtRun: false, many: false });
      } else noteExternal(i, c.name, c.line);
    }

    // Has-edges: from the code first, then from the run.
    const holds = new Map<string, string>();
    for (const f of c.fields) {
      const t = f.newOf ?? f.declaredType ?? null;
      if (t === null) continue;
      if (known(t)) {
        holds.set(f.name, t);
        edges.push({ from: c.name, to: t, kind: 'has', line: f.line, field: f.name, seenAtRun: false, many: false });
      } else noteExternal(t, c.name, f.line);
    }
    for (const r of options.observed ?? []) {
      if (r.from !== c.name || !known(r.to)) continue;
      const at = edges.findIndex((e) => e.kind === 'has' && e.from === r.from && e.to === r.to && e.field === r.field);
      if (at !== -1) {
        const e = edges[at];
        if (e !== undefined) edges[at] = { ...e, seenAtRun: true, many: e.many || r.many };
      } else {
        const f = c.fields.find((x) => x.name === r.field);
        edges.push({ from: c.name, to: r.to, kind: 'has', line: null, field: r.field, seenAtRun: true, many: r.many });
        // A field the run saw holding exactly one known class gets that type in the model.
        const tos = new Set((options.observed ?? []).filter((o) => o.from === c.name && o.field === r.field && known(o.to)).map((o) => o.to));
        if (f !== undefined && tos.size === 1 && !holds.has(f.name)) holds.set(f.name, r.to);
      }
    }
    // Creates-edges: constructed somewhere in the body but not already held through a field.
    for (const t of c.creates ?? []) {
      if (!known(t)) {
        noteExternal(t, c.name, null);
        continue;
      }
      if (t === c.name || edges.some((e) => e.from === c.name && e.to === t && e.kind === 'has')) continue;
      // The line of the first `new` a method records for it, when a reader gives method facts.
      const at = c.methods.flatMap((m) => (m.creates ?? []).filter((x) => x.name === t).map((x) => x.line)).sort((x, y) => x - y)[0] ?? null;
      edges.push({ from: c.name, to: t, kind: 'creates', line: at, seenAtRun: false, many: false });
    }

    const groups = cohesionGroups(c.methods);
    const anyFieldFacts = c.methods.some((m) => m.fieldsUsed !== undefined);
    const concernOf = (m: CodeMethod): string => options.concerns?.[`${c.name}.${m.name}`] ?? (anyFieldFacts ? (groups.get(m.name) ?? NO_FIELDS) : 'not grouped');
    const kind = kindOf(c);

    nodes.push({
      id: c.name,
      name: c.name,
      kind,
      line: c.line,
      fields: c.fields.map((f) => ({ name: f.name, line: f.line, isPrivate: f.isPrivate === true, holds: holds.get(f.name) ?? null })),
      methods: c.methods.map((m) => ({
        name: m.name,
        line: m.line,
        isPrivate: m.isPrivate === true,
        kind: m.kind,
        isStatic: m.isStatic === true,
        isAbstract: m.isAbstract === true || (m.throwsOnly === true && !overrides(c, m.name)),
        concern: m.kind === 'constructor' ? 'construction' : concernOf(m),
      })),
    });

    const methods: Method[] = c.methods
      .filter((m) => m.kind !== 'constructor')
      .map((m) => ({
        name: m.name,
        concern: concernOf(m),
        visibility: m.isPrivate === true ? 'private' : 'public',
        ...(m.throwsOnly === true && overrides(c, m.name) ? { unsupported: true } : {}),
      }));
    const fields: Field[] = c.fields.map((f) => ({ name: f.name, type: holds.get(f.name) ?? null }));
    types.push({ id: c.name, name: c.name, kind, methods, fields, parents });
  }

  const notes = [
    'Every box is a class in your code, and every line is either shown by your code (it has a line number) or was seen when your code ran.',
    'A field is drawn as holding another class only when your code constructs that class into it, declares its type, or a run found that class in it. Other links between your classes are not guessed.',
    'Cohesion groups put two methods together when they use a common field (the constructor is left out). You can rename a group; the grouping itself is counted from your code.',
  ];
  if (options.observed !== undefined) {
    notes.push('Run edges come only from the scenarios that were run: a reference set on a path no scenario took is not shown.');
    if (options.runComplete === false) notes.push('The run had more objects than the walk visits, so some run edges may be missing.');
  }
  if (classes.some((c) => c.methods.some((m) => m.fieldsUsed === undefined && m.kind !== 'constructor'))) notes.push('This language reader does not report which fields each method uses, so methods are not grouped.');

  return { diagram: { nodes, edges, external, duplicates }, model: { types }, provenance: 'derived', notes };
}
