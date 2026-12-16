/**
 * L-5: design-pattern *shapes* in the learner's own classes.
 *
 * Each check looks for the structure a pattern leaves in code, and reports either "the shape is
 * present", with the lines that show it, or "not found". It never says a pattern was used well or
 * badly: whether it was the right choice is a human judgement. A pattern with no structural check
 * here is reported as "not checked by Odyssey", never as absent.
 *
 * The checks read `CodeClass` facts (any language's reader can supply them) and, when given, what
 * a real run observed: which objects held which (`edges`) and which class called which method on
 * objects of which other class (`calls`). Run facts exist only for code that ran, and every piece
 * of evidence from them says so.
 */

import type { CodeClass, CodeMethod, CreatorMap, RunCall, RunEdge } from './fromCode.js';

export type PatternId = 'strategy' | 'state' | 'observer' | 'chain' | 'decorator' | 'factory' | 'singleton' | 'template' | 'polymorphism';

export interface Evidence {
  readonly className: string;
  readonly line: number;
  readonly text: string;
}

export interface PatternResult {
  readonly pattern: PatternId;
  readonly status: 'present' | 'absent';
  /** The structure that was looked for, in one sentence. */
  readonly looksFor: string;
  readonly evidence: ReadonlyArray<Evidence>;
}

/** Facts beyond the classes: what a run observed, and creator tables outside any class. */
export interface PatternContext {
  readonly edges?: ReadonlyArray<RunEdge>;
  readonly calls?: ReadonlyArray<RunCall>;
  readonly creatorMaps?: ReadonlyArray<CreatorMap>;
}

export const PATTERN_LOOKS_FOR: Readonly<Record<PatternId, string>> = {
  strategy:
    'An object that does part of its job by calling a method on another object it was handed or holds, where that object could be swapped: two or more of your classes provide the method, a run saw the call reach objects of two or more classes, or the object is handed in from outside.',
  state: "Objects that stand for the states of a holder: the holder's behaviour comes from its current state object, and the state is replaced as things happen (by the holder, or by the state objects themselves).",
  observer: 'An object that keeps a list of other objects (handed to it, subscribed, or created for it) and, when something happens, calls the same method on every one of them.',
  chain:
    'A request passed along handlers: an object forwards the same call to the next one only when it does not handle it, a list of handlers is tried until one answers, or a loop follows a chain of objects (x = x.next).',
  decorator: 'A class that is handed an object, keeps it, and implements a method by calling the same method on it, adding its own work around it.',
  factory:
    'One place that constructs two or more different classes and gives back the right one for its input: a method that returns one, a table of creators, or a registry that builds them and hands them out by key.',
  singleton: 'A class that keeps an instance of itself in a static field.',
  template: 'A base-class method that calls steps on `this`, where the steps are provided (or replaced) by two or more subclasses.',
  polymorphism: 'Two or more classes that share a base and each provide the same method, called without checking which class the object is.',
};

const methodsOf = (c: CodeClass): ReadonlyArray<CodeMethod> => c.methods.filter((m) => m.kind !== 'constructor');

/** Classes that really implement `method` (a body that is not only a throw), other than `except`. */
function implementors(classes: ReadonlyArray<CodeClass>, method: string, except: string | null): CodeClass[] {
  return classes.filter((c) => c.name !== except && methodsOf(c).some((m) => m.name === method && m.throwsOnly !== true && m.isAbstract !== true));
}

/** What a field is known to hold: from the code, or from a run. Empty when nothing shows it. */
function heldTypes(c: CodeClass, field: string, edges: ReadonlyArray<RunEdge>): Set<string> {
  const out = new Set<string>();
  const f = c.fields.find((x) => x.name === field);
  if (f?.newOf) out.add(f.newOf);
  if (f?.declaredType) out.add(f.declaredType);
  for (const e of edges) if (e.from === c.name && e.field === field) out.add(e.to);
  return out;
}

/** Every class or interface above `name`: its parent chain and, in Java, the interfaces it implements. */
const ancestorsOf = (name: string, byName: ReadonlyMap<string, CodeClass>): Set<string> => {
  const out = new Set<string>();
  const todo = [name];
  while (todo.length > 0) {
    const c = byName.get(todo.pop() ?? '');
    for (const up of [c?.parent ?? null, ...(c?.interfaces ?? [])]) {
      if (up === null || out.has(up)) continue;
      out.add(up);
      todo.push(up);
    }
  }
  return out;
};

const names = (cs: ReadonlyArray<CodeClass>): string => cs.map((c) => c.name).join(', ');

interface Swap {
  readonly holder: CodeClass;
  readonly field: string;
  readonly method: string;
  readonly line: number;
  readonly impls: ReadonlyArray<CodeClass>;
}

/** holder.field.method() with two or more implementors, and the field not shown to hold anything outside them. */
function swaps(classes: ReadonlyArray<CodeClass>, edges: ReadonlyArray<RunEdge>): Swap[] {
  const out: Swap[] = [];
  const byName = new Map(classes.map((c) => [c.name, c]));
  for (const holder of classes) {
    for (const m of holder.methods) {
      for (const call of m.calls ?? []) {
        if (call.via !== 'field' && call.via !== 'lookup') continue;
        const impls = implementors(classes, call.method, holder.name);
        if (impls.length < 2) continue;
        const family = new Set(impls.flatMap((c) => [c.name, ...ancestorsOf(c.name, byName)]));
        if ([...heldTypes(holder, call.field, edges)].some((t) => byName.has(t) && !family.has(t))) continue;
        out.push({ holder, field: call.field, method: call.method, line: call.line, impls });
      }
    }
  }
  return out;
}

/** Run-time polymorphic calls: one class calling the same method on objects of two or more classes. */
function polymorphicCalls(calls: ReadonlyArray<RunCall>): Array<{ from: string; method: string; to: string[] }> {
  const groups = new Map<string, Set<string>>();
  for (const c of calls) {
    const k = `${c.from}|${c.method}`;
    const s = groups.get(k) ?? new Set<string>();
    s.add(c.to);
    groups.set(k, s);
  }
  return [...groups]
    .filter(([, to]) => to.size >= 2)
    .map(([k, to]) => {
      const [from = '', method = ''] = k.split('|');
      return { from, method, to: [...to].sort() };
    });
}

const callLine = (c: CodeClass | undefined, method: string): number => c?.methods.flatMap((m) => (m.calls ?? []).filter((x) => x.method === method)).map((x) => x.line)[0] ?? c?.line ?? 0;

function strategy(classes: ReadonlyArray<CodeClass>, ctx: PatternContext): Evidence[] {
  const out: Evidence[] = swaps(classes, ctx.edges ?? []).map((s) => ({
    className: s.holder.name,
    line: s.line,
    text: `${s.holder.name} calls ${s.method}() on what it holds in ${s.field}; ${names(s.impls)} each provide ${s.method}().`,
  }));
  const byName = new Map(classes.map((c) => [c.name, c]));
  for (const p of polymorphicCalls(ctx.calls ?? [])) {
    out.push({
      className: p.from,
      line: callLine(byName.get(p.from), p.method),
      text: `When your code ran, ${p.from} called ${p.method}() on objects of ${String(p.to.length)} different classes (${p.to.join(', ')}): the behaviour changed with the object.`,
    });
  }
  // A collaborator handed in from outside and then asked to do part of the job: a slot another
  // implementation can fill. The call may come from the holder (this.f.m()) or through it (x.f.m()).
  for (const c of classes) {
    const ctor = c.methods.find((m) => m.kind === 'constructor');
    for (const st of ctor?.stores ?? []) {
      for (const user of classes) {
        for (const m of methodsOf(user)) {
          for (const x of m.calls ?? []) {
            if (x.field !== st.field || !((x.via === 'field' && user === c) || x.via === 'member') || (user === c && x.method === m.name)) continue;
            if (implementors(classes, x.method, c.name).length === 0) continue;
            // The line is the call's, in the user's class (another file in Java).
            out.push({
              className: user.name,
              line: x.line,
              text: `${c.name} is handed ${st.field} when constructed (line ${String(st.line)}), and ${user.name}.${m.name}() asks it to ${x.method}(); any object with ${x.method}() can be handed in instead.`,
            });
          }
        }
      }
    }
  }
  return out;
}

function state(classes: ReadonlyArray<CodeClass>, ctx: PatternContext): Evidence[] {
  const out: Evidence[] = [];
  for (const s of swaps(classes, ctx.edges ?? [])) {
    const byHolder = s.holder.methods.filter((m) => m.kind !== 'constructor' && (m.writes ?? []).includes(s.field));
    const byStates = classes.flatMap((c) => c.methods.flatMap((m) => (m.paramWrites ?? []).filter((w) => w.field === s.field).map((w) => ({ c, w }))));
    if (byHolder.length === 0 && byStates.length === 0) continue;
    out.push({ className: s.holder.name, line: s.line, text: `${s.holder.name} delegates ${s.method}() to ${s.field}, whose behaviour differs across ${names(s.impls)}.` });
    for (const m of byHolder) out.push({ className: s.holder.name, line: m.line, text: `${s.holder.name}.${m.name}() replaces ${s.field}.` });
    for (const { c, w } of byStates) out.push({ className: c.name, line: w.line, text: `${c.name} sets ${w.param}.${s.field}: a state object moves the holder to another state.` });
  }
  // State objects that move their holder, even when the holder's caller does the delegating:
  // two or more classes set the same field on the object they are given, and share its methods.
  const movers = new Map<string, Array<{ c: CodeClass; line: number }>>();
  for (const c of classes) for (const m of c.methods) for (const w of m.paramWrites ?? []) movers.set(w.field, [...(movers.get(w.field) ?? []), { c, line: w.line }]);
  for (const [field, ws] of movers) {
    const cs = [...new Map(ws.map((w) => [w.c.name, w.c])).values()];
    const first = cs[0];
    if (cs.length < 2 || first === undefined) continue;
    const shared = methodsOf(first).filter((m) => cs.every((c) => c.methods.some((x) => x.name === m.name)));
    if (shared.length === 0) continue;
    out.push({ className: first.name, line: ws[0]?.line ?? 0, text: `${names(cs)} each provide ${shared.map((m) => `${m.name}()`).join(', ')} and set the ${field} of the object they are given: each state decides the next one.` });
  }
  return out;
}

/** Fields that hold a list of other objects: handed in, subscribed to, or created for it. */
function subscriberLists(c: CodeClass, classes: ReadonlyArray<CodeClass>): Map<string, string> {
  const out = new Map<string, string>();
  const ctor = c.methods.find((m) => m.kind === 'constructor');
  for (const st of ctor?.stores ?? []) out.set(st.field, `handed to ${c.name} when constructed (line ${String(st.line)})`);
  for (const m of c.methods) for (const b of m.builds ?? []) out.set(b.field, `created for it as ${b.classes.join(', ')} (line ${String(b.line)})`);
  for (const m of c.methods) for (const k of m.collects ?? []) if (k.onThis !== false) out.set(k.field, `added to by ${c.name}.${m.name}() (line ${String(k.line)})`);
  for (const other of classes)
    for (const m of other.methods) for (const k of m.collects ?? []) if (k.onThis === false && c.fields.some((f) => f.name === k.field)) out.set(k.field, `added to by ${other.name}.${m.name}() (line ${String(k.line)})`);
  return out;
}

function observer(classes: ReadonlyArray<CodeClass>): Evidence[] {
  const out: Evidence[] = [];
  for (const c of classes) {
    const lists = subscriberLists(c, classes);
    for (const m of c.methods) {
      for (const x of m.calls ?? []) {
        if (x.via !== 'each' || x.stops === true || !lists.has(x.field)) continue;
        if (x.method !== '()' && implementors(classes, x.method, c.name).length === 0) continue;
        out.push({ className: c.name, line: x.line, text: `${c.name}.${m.name}() calls ${x.method === '()' ? 'every subscriber' : `${x.method}() on every object`} in ${x.field}, a list ${lists.get(x.field) ?? ''}.` });
      }
    }
  }
  return out;
}

function chain(classes: ReadonlyArray<CodeClass>): Evidence[] {
  const out: Evidence[] = [];
  for (const c of classes) {
    for (const m of methodsOf(c)) {
      for (const x of m.calls ?? []) {
        if (x.via === 'field' && x.method === m.name && x.guarded) out.push({ className: c.name, line: x.line, text: `${c.name}.${m.name}() passes the request on to ${x.field}.${m.name}() only when it does not handle it.` });
        if (x.via === 'each' && x.stops === true && x.method !== '()' && implementors(classes, x.method, c.name).length >= 1)
          out.push({ className: c.name, line: x.line, text: `${c.name}.${m.name}() tries ${x.method}() on the handlers in ${x.field} in turn and can stop at the first that answers.` });
      }
      for (const f of m.follows ?? []) {
        if (!classes.some((k) => k.fields.some((x) => x.name === f.field))) continue;
        out.push({ className: c.name, line: f.line, text: `${c.name}.${m.name}() follows a chain of objects through ${f.field}, passing the request along it.` });
      }
    }
  }
  return out;
}

function decorator(classes: ReadonlyArray<CodeClass>): Evidence[] {
  const out: Evidence[] = [];
  for (const c of classes) {
    const ctor = c.methods.find((m) => m.kind === 'constructor');
    const handed = new Set((ctor?.stores ?? []).map((s) => s.field));
    for (const m of methodsOf(c)) {
      for (const x of m.calls ?? []) {
        if (x.via !== 'field' || x.method !== m.name || x.guarded || !handed.has(x.field)) continue;
        if (implementors(classes, m.name, c.name).length < 1) continue;
        out.push({ className: c.name, line: x.line, text: `${c.name} is handed ${x.field} and implements ${m.name}() by calling ${x.field}.${m.name}(), adding its own work around it.` });
      }
    }
  }
  return out;
}

function factory(classes: ReadonlyArray<CodeClass>, ctx: PatternContext): Evidence[] {
  const out: Evidence[] = [];
  for (const c of classes) {
    for (const m of c.methods) {
      const made = [...new Set((m.creates ?? []).filter((x) => x.returned).map((x) => x.name))];
      if (made.length >= 2) out.push({ className: c.name, line: m.line, text: `${c.name}.${m.name === 'constructor' ? 'constructor' : `${m.name}()`} returns a new ${made.join(' or a new ')} depending on its input.` });
    }
  }
  // A registry: one class builds a keyed table of two or more different classes and hands them out by key.
  for (const c of classes) {
    for (const m of c.methods) {
      for (const b of m.builds ?? []) {
        const kinds = [...new Set(b.classes)];
        if (kinds.length < 2) continue;
        // Handed out by key: `field.get(k)`, a lookup on the field, or (C++ keeps ordered pairs) a
        // method that takes a key, reads the field and changes nothing.
        const handsOut = c.methods.some(
          (u) =>
            (u.calls ?? []).some((x) => (x.via === 'field' && x.field === b.field && x.method === 'get') || (x.via === 'lookup' && x.field === b.field)) ||
            (u.kind !== 'constructor' && (u.params ?? []).length >= 1 && (u.fieldsUsed ?? []).includes(b.field) && (u.writes ?? []).length === 0 && (u.creates ?? []).length === 0),
        );
        if (handsOut) out.push({ className: c.name, line: b.line, text: `${c.name} creates ${kinds.join(', ')} in one place, keeps them in ${b.field} by key, and hands them out by key, so callers never name a concrete class.` });
      }
    }
  }
  for (const t of ctx.creatorMaps ?? []) out.push({ className: '(top level)', line: t.line, text: `${t.name} is a table of creators: its entries return a new ${t.makes.join(', a new ')}.` });
  return out;
}

function singleton(classes: ReadonlyArray<CodeClass>): Evidence[] {
  return classes.flatMap((c) => (c.staticSelf ? [{ className: c.name, line: c.staticSelf.line, text: `${c.name} keeps an instance of itself in the static field ${c.staticSelf.field}.` }] : []));
}

function template(classes: ReadonlyArray<CodeClass>): Evidence[] {
  const out: Evidence[] = [];
  for (const base of classes) {
    const subs = classes.filter((c) => c.parent === base.name);
    if (subs.length < 2) continue;
    for (const m of methodsOf(base)) {
      for (const x of m.calls ?? []) {
        if (x.via !== 'self' || x.method === m.name) continue;
        const overriders = subs.filter((s) => s.methods.some((sm) => sm.name === x.method && sm.throwsOnly !== true));
        if (overriders.length >= 2) out.push({ className: base.name, line: x.line, text: `${base.name}.${m.name}() calls this.${x.method}(), which ${names(overriders)} each provide.` });
      }
    }
  }
  return out;
}

/**
 * Calls the code shows on an object declared as `base` (languages with declared types): a field
 * typed `base` or holding `base` items, a parameter or local declared `base`, or `base`'s own code calling its overridable method. Only
 * methods that make no type checks count, since a type check means the caller does pick the class.
 */
function staticCallsOn(classes: ReadonlyArray<CodeClass>, base: string, method: string): Array<{ from: CodeClass; line: number; what: string }> {
  const out: Array<{ from: CodeClass; line: number; what: string }> = [];
  const names = new RegExp(`(^|[^A-Za-z0-9_])${base}([^A-Za-z0-9_]|$)`);
  for (const c of classes) {
    for (const m of c.methods) {
      if ((m.typeChecks?.length ?? 0) > 0) continue;
      for (const x of m.calls ?? []) {
        if (x.method !== method) continue;
        if (x.via === 'self' && c.name === base) out.push({ from: c, line: x.line, what: 'itself (a subclass object)' });
        if (x.via === 'typed') {
          if (x.declaredType !== undefined && names.test(x.declaredType)) out.push({ from: c, line: x.line, what: `${x.field} in ${m.kind === 'constructor' ? 'the constructor' : `${m.name}()`}` });
          continue;
        }
        if (x.via !== 'field' && x.via !== 'each' && x.via !== 'lookup') continue;
        const declared = c.fields.find((f) => f.name === x.field)?.declaredType ?? null;
        if (declared !== null && names.test(declared)) out.push({ from: c, line: x.line, what: `${x.via === 'field' ? '' : 'the items of '}${x.field}` });
      }
    }
  }
  return out;
}

function polymorphism(classes: ReadonlyArray<CodeClass>, ctx: PatternContext): Evidence[] {
  const out: Evidence[] = [];
  const byName = new Map(classes.map((c) => [c.name, c]));
  for (const base of classes) {
    const subs = classes.filter((c) => ancestorsOf(c.name, byName).has(base.name));
    if (subs.length < 2) continue;
    const shared = [...new Set(subs.flatMap((s) => methodsOf(s).map((m) => m.name)))].filter((name) => subs.filter((s) => s.methods.some((m) => m.name === name && m.throwsOnly !== true)).length >= 2);
    for (const name of shared) {
      const ran = (ctx.calls ?? []).filter((c) => c.method === name && subs.some((s) => s.name === c.to));
      const seen = new Set(ran.map((c) => c.to));
      const providers = subs.filter((s) => s.methods.some((m) => m.name === name && m.throwsOnly !== true && m.isAbstract !== true));
      if (seen.size >= 2)
        out.push({
          className: base.name,
          line: base.line,
          text: `${names(subs.filter((s) => seen.has(s.name)))} extend ${base.name} and each provide ${name}(); when your code ran, ${[...new Set(ran.map((c) => c.from))].join(', ')} called it on objects of each without checking which class it had.`,
        });
      else if (providers.length >= 2)
        for (const site of staticCallsOn(classes, base.name, name))
          out.push({
            className: site.from.name,
            line: site.line,
            text: `${site.from.name} calls ${name}() on ${site.what}, declared as ${base.name}, without checking which class it has; ${names(providers)} each provide ${name}().`,
          });
    }
  }
  return out;
}

/** Runs one pattern check on the learner's classes. */
export function checkPattern(pattern: PatternId, classes: ReadonlyArray<CodeClass>, ctx: PatternContext = {}): PatternResult {
  const evidence = {
    strategy: () => strategy(classes, ctx),
    state: () => state(classes, ctx),
    observer: () => observer(classes),
    chain: () => chain(classes),
    decorator: () => decorator(classes),
    factory: () => factory(classes, ctx),
    singleton: () => singleton(classes),
    template: () => template(classes),
    polymorphism: () => polymorphism(classes, ctx),
  }[pattern]();
  return { pattern, status: evidence.length > 0 ? 'present' : 'absent', looksFor: PATTERN_LOOKS_FOR[pattern], evidence };
}

/**
 * Which structural check, if any, a pattern name from a problem's reference maps to. A name maps
 * only when the reference means that code structure; names for domain ideas (a text template,
 * state kept as a value, a state table, a value object…) map to null and are reported as not
 * checked.
 */
export function patternFor(name: string): PatternId | null {
  const n = name.toLowerCase();
  if (/state machine|as data|as a table|lifecycle|as state\)|state per /.test(n)) return null;
  if (/^state\b/.test(n)) return 'state';
  if (/strategy|polic(y|ies) objects|polymorphic channels/.test(n)) return 'strategy';
  if (/observer|publish\/subscribe/.test(n)) return 'observer';
  if (/chain of responsibility/.test(n)) return 'chain';
  if (/decorator/.test(n)) return 'decorator';
  if (/factory/.test(n)) return 'factory';
  if (/singleton/.test(n)) return 'singleton';
  if (/template method/.test(n)) return 'template';
  if (/polymorphi/.test(n)) return 'polymorphism';
  return null;
}

export type NamedPatternResult = { readonly name: string } & ({ readonly checked: false; readonly reason: string } | ({ readonly checked: true } & PatternResult));

/** For each pattern a problem's reference names: the shape check on the learner's classes, or why there is none. */
export function checkNamedPatterns(patternNames: ReadonlyArray<string>, classes: ReadonlyArray<CodeClass>, ctx: PatternContext = {}): NamedPatternResult[] {
  return patternNames.map((name) => {
    const id = patternFor(name);
    if (id === null) return { name, checked: false, reason: 'Odyssey has no structural check for this idea, so it is not checked; compare your design with the reference by reading.' };
    return { name, checked: true, ...checkPattern(id, classes, ctx) };
  });
}
