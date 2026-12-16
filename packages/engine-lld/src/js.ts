/**
 * The JavaScript reader for LLD: the learner's source → `CodeClass` facts for `fromCode`,
 * the structural checks and the pattern checks. Imported as `@odyssey/engine-lld/js`, so the
 * parser (acorn, through learner-js) loads only on pages that read learner code.
 *
 * Everything here is read from the parse: no regular expressions over source text, no guessing
 * from names. A fact the parse cannot show (JavaScript has no declared types) is simply absent,
 * and the run-time observation (`captureSource`) fills what it can from a real run.
 */

import { extractClasses, parseLearner } from '@odyssey/learner-js';
import type { CodeClass, CodeMethod, CreatorMap } from './fromCode.js';

interface Node {
  readonly type: string;
  readonly start: number;
  readonly loc?: { readonly start: { readonly line: number } };
  readonly [key: string]: unknown;
}

const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && typeof (v as { type?: unknown }).type === 'string';
const kids = (n: Node): Node[] => {
  const out: Node[] = [];
  for (const [k, v] of Object.entries(n)) {
    if (k === 'loc') continue;
    if (Array.isArray(v)) for (const x of v) if (isNode(x)) out.push(x);
    if (isNode(v)) out.push(v);
  }
  return out;
};
const lineOf = (n: Node): number => n.loc?.start.line ?? 0;
const FN = new Set(['FunctionDeclaration', 'FunctionExpression']);
const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement']);
const GUARDS = new Set(['IfStatement', 'ConditionalExpression', 'LogicalExpression', 'SwitchCase']);

/** `this.f` → 'f'; anything else → null. */
const thisField = (n: unknown): string | null =>
  isNode(n) && n.type === 'MemberExpression' && isNode(n['object']) && n['object'].type === 'ThisExpression' && n['computed'] !== true && isNode(n['property'])
    ? ((n['property']['name'] as string | undefined) ?? null)
    : null;

/** The held collection a loop or call iterates: `this.f`, `this.f.values()`, `[...this.f]`. */
function heldCollection(n: unknown): string | null {
  if (!isNode(n)) return null;
  const direct = thisField(n);
  if (direct !== null) return direct;
  if (n.type === 'CallExpression' && isNode(n['callee']) && n['callee'].type === 'MemberExpression') return thisField(n['callee']['object']);
  if (n.type === 'ArrayExpression') {
    const els = n['elements'] as unknown[];
    const only = els.length === 1 ? els[0] : undefined;
    if (isNode(only) && only.type === 'SpreadElement') return heldCollection(only['argument']);
  }
  return null;
}

const propName = (n: unknown): string | null => (isNode(n) && n.type === 'Identifier' ? (n['name'] as string) : isNode(n) && n.type === 'PrivateIdentifier' ? `#${n['name'] as string}` : null);

function methodFacts(fn: Node, known: ReadonlySet<string>): Omit<CodeMethod, 'name' | 'line' | 'kind'> {
  const params = (fn['params'] as Node[]).map((p) => (p.type === 'Identifier' ? (p['name'] as string) : p.type === 'AssignmentPattern' && isNode(p['left']) ? ((p['left']['name'] as string | undefined) ?? '') : '')).filter((x) => x !== '');
  const paramSet = new Set(params);
  const body = fn['body'] as Node;
  const stmts = body.type === 'BlockStatement' ? (body['body'] as Node[]) : [];
  const throwsOnly = stmts.length === 1 && stmts[0]?.type === 'ThrowStatement';

  const calls: Array<{ via: 'field' | 'each' | 'lookup' | 'self' | 'member'; field: string; method: string; line: number; guarded: boolean; stops?: boolean }> = [];
  const creates: Array<{ name: string; line: number; returned: boolean }> = [];
  const writes = new Set<string>();
  const paramWrites: Array<{ param: string; field: string; line: number }> = [];
  const collects: Array<{ field: string; param: string; line: number; onThis: boolean }> = [];
  const stores: Array<{ field: string; param: string; line: number }> = [];
  const builds: Array<{ field: string; classes: string[]; line: number }> = [];
  const follows: Array<{ field: string; line: number }> = [];
  const typeChecks: Array<{ line: number; text: string }> = [];
  const handledCallbacks = new Set<Node>();

  /** True when a loop body can end the loop early (return or break inside it, not in a nested function). */
  const canStop = (n: Node): boolean => n.type === 'ReturnStatement' || n.type === 'BreakStatement' || (!FN.has(n.type) && n.type !== 'ArrowFunctionExpression' && kids(n).some(canStop));
  /** True when a statement ends the method on some path: an if whose branch returns or throws. */
  const earlyExit = (n: Node): boolean => n.type === 'IfStatement' && kids(n).some((k) => k.type === 'ReturnStatement' || k.type === 'ThrowStatement' || (k.type === 'BlockStatement' && (k['body'] as Node[]).some((s) => s.type === 'ReturnStatement' || s.type === 'ThrowStatement')));

  /** `each` maps a loop variable to the held collection it walks, and whether the walk can stop early. */
  const walk = (n: Node, guarded: boolean, each: ReadonlyMap<string, { field: string; stops: boolean }>, returned: boolean): void => {
    if (FN.has(n.type)) return; // a nested function has its own `this`
    const g = guarded || GUARDS.has(n.type) || LOOPS.has(n.type);
    let eachHere = each;

    if (n.type === 'ForOfStatement') {
      const coll = heldCollection(n['right']);
      const left = n['left'] as Node;
      const decl = left.type === 'VariableDeclaration' ? ((left['declarations'] as Node[])[0]?.['id'] as Node | undefined) : left;
      if (coll !== null && decl?.type === 'Identifier') eachHere = new Map([...each, [decl['name'] as string, { field: coll, stops: canStop(n['body'] as Node) }]]);
    }
    if (LOOPS.has(n.type)) {
      // Following a chain inside a loop: `x = x.next`.
      const scan = (k: Node): void => {
        if (k.type === 'AssignmentExpression' && isNode(k['left']) && k['left'].type === 'Identifier' && isNode(k['right']) && k['right'].type === 'MemberExpression') {
          const r = k['right'];
          const f = propName(r['property']);
          if (isNode(r['object']) && r['object'].type === 'Identifier' && r['object']['name'] === k['left']['name'] && f !== null && r['computed'] !== true) follows.push({ field: f, line: lineOf(k) });
        }
        for (const c of kids(k)) if (!FN.has(c.type)) scan(c);
      };
      scan(n);
    }
    if (n.type === 'CallExpression' && isNode(n['callee']) && n['callee'].type === 'MemberExpression') {
      const callee = n['callee'];
      const method = propName(callee['property']);
      const obj = callee['object'];
      const field = thisField(obj);
      const args = n['arguments'] as Node[];
      if (method !== null && field !== null) {
        if (['push', 'add', 'set', 'unshift'].includes(method)) {
          for (const a of args) if (a.type === 'Identifier' && paramSet.has(a['name'] as string)) collects.push({ field, param: a['name'] as string, line: lineOf(n), onThis: true });
        }
        // Iteration callbacks over a held collection: this.f.forEach(x => x.m()), .map, .some…
        const cb = args[0];
        if (['forEach', 'map', 'filter', 'some', 'every', 'find', 'findIndex', 'reduce', 'flatMap'].includes(method) && isNode(cb) && cb.type === 'ArrowFunctionExpression') {
          const p0 = (cb['params'] as Node[])[method === 'reduce' ? 1 : 0];
          if (p0?.type === 'Identifier') {
            const stops = ['some', 'every', 'find', 'findIndex'].includes(method);
            walk(cb['body'] as Node, true, new Map([...eachHere, [p0['name'] as string, { field, stops }]]), false);
            handledCallbacks.add(cb);
          }
        }
        calls.push({ via: 'field', field, method, line: lineOf(n), guarded: g });
      } else if (method !== null && isNode(obj) && obj.type === 'Identifier' && eachHere.has(obj['name'] as string)) {
        const e = eachHere.get(obj['name'] as string);
        calls.push({ via: 'each', field: e?.field ?? '', method, line: lineOf(n), guarded: true, stops: e?.stops ?? false });
      } else if (method !== null && isNode(obj) && obj.type === 'ThisExpression') {
        calls.push({ via: 'self', field: '', method, line: lineOf(n), guarded: g });
      } else if (method !== null && isNode(obj)) {
        // this.f.get(k).m() or this.f[k].m(): a call on an item looked up in a held map.
        const looked =
          obj.type === 'CallExpression' && isNode(obj['callee']) && obj['callee'].type === 'MemberExpression' && propName(obj['callee']['property']) === 'get'
            ? thisField(obj['callee']['object'])
            : obj.type === 'MemberExpression' && obj['computed'] === true
              ? thisField(obj['object'])
              : null;
        if (looked !== null) calls.push({ via: 'lookup', field: looked, method, line: lineOf(n), guarded: g });
        // x.f.m(): a call through a field of some other object.
        else if (obj.type === 'MemberExpression' && obj['computed'] !== true && !(isNode(obj['object']) && obj['object'].type === 'ThisExpression')) {
          const f = propName(obj['property']);
          if (f !== null) calls.push({ via: 'member', field: f, method, line: lineOf(n), guarded: g });
        }
        // x.f.push(p): adding to a collection another object holds.
        if (['push', 'add', 'unshift'].includes(method) && obj.type === 'MemberExpression' && obj['computed'] !== true && isNode(obj['object']) && obj['object'].type !== 'ThisExpression') {
          const f = propName(obj['property']);
          for (const a of args) if (f !== null && a.type === 'Identifier') collects.push({ field: f, param: a['name'] as string, line: lineOf(n), onThis: false });
        }
      }
    }
    if (n.type === 'CallExpression' && isNode(n['callee']) && n['callee'].type === 'Identifier' && eachHere.has(n['callee']['name'] as string)) {
      const e = eachHere.get(n['callee']['name'] as string);
      calls.push({ via: 'each', field: e?.field ?? '', method: '()', line: lineOf(n), guarded: true, stops: e?.stops ?? false });
    }
    if (n.type === 'NewExpression' && isNode(n['callee']) && n['callee'].type === 'Identifier') {
      const name = n['callee']['name'] as string;
      if (known.has(name)) creates.push({ name, line: lineOf(n), returned });
    }
    if (n.type === 'AssignmentExpression' && isNode(n['left']) && n['left'].type === 'MemberExpression') {
      const f = thisField(n['left']);
      if (f !== null) writes.add(f);
      const rv = n['right'];
      if (f !== null && isNode(rv) && rv.type === 'Identifier' && paramSet.has(rv['name'] as string)) stores.push({ field: f, param: rv['name'] as string, line: lineOf(n) });
      // A held collection filled with new objects: [new A()], new Map([[k, new A()]]), { k: new A() }.
      if (f !== null && isNode(rv)) {
        const newOf = (el: unknown): string[] => (isNode(el) && el.type === 'NewExpression' && isNode(el['callee']) && known.has(el['callee']['name'] as string) ? [el['callee']['name'] as string] : []);
        const firstArg = rv.type === 'NewExpression' ? (rv['arguments'] as Node[])[0] : undefined;
        const items: unknown[] =
          rv.type === 'ArrayExpression'
            ? (rv['elements'] as unknown[])
            : rv.type === 'ObjectExpression'
              ? (rv['properties'] as Node[]).map((p) => p['value'])
              : rv.type === 'NewExpression' && isNode(rv['callee']) && ['Map', 'Set'].includes(rv['callee']['name'] as string) && isNode(firstArg) && firstArg.type === 'ArrayExpression'
                ? (firstArg['elements'] as unknown[]).map((pair) => (isNode(pair) && pair.type === 'ArrayExpression' ? (pair['elements'] as unknown[])[1] : pair))
                : [];
        const made = items.flatMap(newOf);
        if (made.length > 0) builds.push({ field: f, classes: made, line: lineOf(n) });
      }
      const obj = n['left']['object'];
      const prop = propName(n['left']['property']);
      if (isNode(obj) && obj.type === 'Identifier' && paramSet.has(obj['name'] as string) && prop !== null && n['left']['computed'] !== true)
        paramWrites.push({ param: obj['name'] as string, field: prop, line: lineOf(n) });
    }
    if (n.type === 'BinaryExpression') {
      const op = n['operator'] as string;
      const l = n['left'];
      const r = n['right'];
      const typeField = (x: unknown): boolean => isNode(x) && x.type === 'MemberExpression' && ['type', 'kind'].includes(propName(x['property']) ?? '');
      const literal = (x: unknown): boolean => isNode(x) && x.type === 'Literal' && typeof x['value'] === 'string';
      if (op === 'instanceof' && isNode(r) && r.type === 'Identifier') typeChecks.push({ line: lineOf(n), text: `instanceof ${r['name'] as string}` });
      if ((op === '===' || op === '==') && ((typeField(l) && literal(r)) || (typeField(r) && literal(l)))) typeChecks.push({ line: lineOf(n), text: 'type field compared with a literal' });
    }
    if (n.type === 'SwitchStatement' && isNode(n['discriminant']) && n['discriminant'].type === 'MemberExpression' && ['type', 'kind'].includes(propName(n['discriminant']['property']) ?? ''))
      typeChecks.push({ line: lineOf(n), text: 'switch on a type field' });

    const isReturn = n.type === 'ReturnStatement' || (n.type === 'ArrowFunctionExpression' && (n['body'] as Node).type !== 'BlockStatement');
    // In a block, everything after an `if (…) return/throw` only runs on some paths.
    let after = false;
    for (const k of kids(n)) {
      if (handledCallbacks.has(k)) continue;
      const gk = g || after;
      if (n.type === 'ArrowFunctionExpression' && k === n['body'] && isReturn) walk(k, gk, eachHere, true);
      else if (n.type === 'ReturnStatement') walk(k, gk, eachHere, k.type === 'NewExpression' || k.type === 'ConditionalExpression');
      else if (n.type === 'ConditionalExpression' && returned) walk(k, gk, eachHere, true);
      else walk(k, gk, eachHere, false);
      if (n.type === 'BlockStatement' && earlyExit(k)) after = true;
    }
  };
  walk(body, false, new Map(), false);
  return { params, throwsOnly, calls, creates, stores, builds, follows, writes: [...writes].sort(), paramWrites, collects, typeChecks };
}

export type ReadJs = { readonly ok: true; readonly classes: ReadonlyArray<CodeClass>; readonly creatorMaps: ReadonlyArray<CreatorMap> } | { readonly ok: false; readonly message: string; readonly line: number; readonly column: number };

/** Reads the learner's JavaScript into language-neutral class facts. */
export function readJs(source: string): ReadJs {
  const ex = extractClasses(source);
  if (!ex.ok) return ex;
  const parsed = parseLearner(source);
  if (!parsed.ok) return parsed;
  const known = new Set(ex.classes.map((c) => c.name));
  const classNodes = new Map<string, Node>();
  const find = (n: Node, binding: string | null): void => {
    if ((n.type === 'ClassDeclaration' || n.type === 'ClassExpression') && (isNode(n['id']) || binding !== null)) {
      const name = isNode(n['id']) ? (n['id']['name'] as string) : (binding ?? '');
      if (!classNodes.has(name)) classNodes.set(name, n);
    }
    if (n.type === 'VariableDeclarator' && isNode(n['id']) && n['id'].type === 'Identifier' && isNode(n['init'])) {
      find(n['init'], n['id']['name'] as string);
      return;
    }
    for (const k of kids(n)) find(k, null);
  };
  find(parsed.ast as unknown as Node, null);

  const classes = ex.classes.map((c): CodeClass => {
    const node = classNodes.get(c.name);
    const members = node === undefined ? [] : (((node['body'] as Node)['body'] as Node[]) ?? []);
    let staticSelf: CodeClass['staticSelf'] = null;
    const methods = c.methods.map((m): CodeMethod => {
      const def = members.find((x) => x.type === 'MethodDefinition' && propName(x['key']) === m.name && lineOf(x) === m.line);
      const facts = def === undefined ? {} : methodFacts(def['value'] as Node, known);
      // `X.instance = new X()` or `this.constructor.instance = …` inside a static method.
      if (def !== undefined && def['static'] === true) {
        const scan = (n: Node): void => {
          if (n.type === 'AssignmentExpression' && isNode(n['left']) && n['left'].type === 'MemberExpression' && isNode(n['right']) && n['right'].type === 'NewExpression') {
            const obj = n['left']['object'];
            const target = isNode(obj) && obj.type === 'Identifier' ? (obj['name'] as string) : isNode(obj) && obj.type === 'ThisExpression' ? c.name : null;
            const made = isNode(n['right']['callee']) ? (n['right']['callee']['name'] as string | undefined) : undefined;
            if (target === c.name && (made === c.name || (isNode(n['right']['callee']) && n['right']['callee'].type === 'ThisExpression'))) staticSelf = { field: propName(n['left']['property']) ?? '?', line: lineOf(n) };
          }
          for (const k of kids(n)) if (!FN.has(k.type)) scan(k);
        };
        scan((def['value'] as Node)['body'] as Node);
      }
      return { name: m.name, line: m.line, kind: m.kind, isStatic: m.isStatic, isPrivate: m.isPrivate, fieldsUsed: m.fieldsUsed, ...facts };
    });
    for (const x of members) {
      if (x.type === 'PropertyDefinition' && x['static'] === true && isNode(x['value']) && x['value'].type === 'NewExpression' && isNode(x['value']['callee']) && x['value']['callee']['name'] === c.name)
        staticSelf = { field: propName(x['key']) ?? '?', line: lineOf(x) };
    }
    return { name: c.name, line: c.line, parent: c.parent, methods, fields: c.fields, creates: c.creates, staticSelf };
  });
  // Creator tables at the top level: an object literal or a Map whose values are arrow functions
  // returning `new X` for two or more different classes.
  const creatorMaps: CreatorMap[] = [];
  for (const st of ((parsed.ast as unknown as Node)['body'] as Node[]) ?? []) {
    if (st.type !== 'VariableDeclaration') continue;
    for (const d of st['declarations'] as Node[]) {
      const init = d['init'];
      if (!isNode(init) || !isNode(d['id'])) continue;
      const values: unknown[] =
        init.type === 'ObjectExpression'
          ? (init['properties'] as Node[]).map((p) => p['value'])
          : init.type === 'NewExpression' && isNode(init['callee']) && init['callee']['name'] === 'Map' && isNode((init['arguments'] as Node[])[0]) && (init['arguments'] as Node[])[0]?.type === 'ArrayExpression'
            ? (((init['arguments'] as Node[])[0]?.['elements'] as unknown[]) ?? []).map((pair) => (isNode(pair) && pair.type === 'ArrayExpression' ? (pair['elements'] as unknown[])[1] : null))
            : [];
      const makes = values.flatMap((v) => {
        if (!isNode(v) || v.type !== 'ArrowFunctionExpression') return [];
        const b = v['body'];
        return isNode(b) && b.type === 'NewExpression' && isNode(b['callee']) && known.has(b['callee']['name'] as string) ? [b['callee']['name'] as string] : [];
      });
      if (new Set(makes).size >= 2) creatorMaps.push({ name: (d['id']['name'] as string | undefined) ?? '?', line: lineOf(d), makes: [...new Set(makes)] });
    }
  }
  return { ok: true, classes, creatorMaps };
}

/**
 * Source to run once, separately from the judged run, to observe the learner's objects:
 * - every instance of the learner's classes that is constructed (a wrapper around each class);
 * - every call one of their objects makes to a method of another of their classes, counted by
 *   (caller class, callee class, method): a call graph of what really happened.
 * `__odysseyInstances()` returns { made, calls, skipped }. The learner's code itself is not
 * changed. If this run's outputs differ from the judged run's, the observation changed
 * behaviour and what it found must not be shown.
 */
export function captureSource(source: string, classNames: ReadonlyArray<string>): string {
  const safe = classNames.filter((n) => /^[A-Za-z_$][\w$]*$/.test(n));
  const wraps = safe
    .map(
      (n) =>
        `try { __odysseyMethods(${n}); ${n} = new Proxy(${n}, { construct(t, a, nt) { const o = Reflect.construct(t, a, nt); __odysseyMade.push(o); return o; } }); } catch (e) { __odysseySkipped.push(${JSON.stringify(n)}); }`,
    )
    .join('\n');
  return `${source}
;var __odysseyMade = [], __odysseySkipped = [], __odysseyStack = [], __odysseyCalls = new Map();
function __odysseyMethods(C) {
  const proto = C.prototype;
  for (const k of Object.getOwnPropertyNames(proto)) {
    if (k === 'constructor') continue;
    const d = Object.getOwnPropertyDescriptor(proto, k);
    if (d === undefined || typeof d.value !== 'function') continue;
    const f = d.value;
    proto[k] = function (...a) {
      const callee = (this !== null && typeof this === 'object' && this.constructor && this.constructor.name) || C.name;
      const caller = __odysseyStack.length > 0 ? __odysseyStack[__odysseyStack.length - 1] : null;
      if (caller !== null && caller !== callee) {
        const key = caller + '|' + callee + '|' + k;
        __odysseyCalls.set(key, (__odysseyCalls.get(key) || 0) + 1);
      }
      __odysseyStack.push(callee);
      try { return f.apply(this, a); } finally { __odysseyStack.pop(); }
    };
  }
}
${wraps}
function __odysseyInstances() {
  return { made: __odysseyMade, skipped: __odysseySkipped, calls: [...__odysseyCalls].map(([k, count]) => { const [from, to, method] = k.split('|'); return { from, to, method, count }; }) };
}
`;
}
