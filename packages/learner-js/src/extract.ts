import { FUNCTION_TYPES, children, isNode, parseLearner, type Node } from './ast.js';

/**
 * The classes a learner's code declares, read from the parse — the "declared" half of an LLD
 * class diagram. The other half, which instance held which at run time, is observed by running
 * the code (see `observeGraph`); the diagram labels every edge with where it came from.
 */
export interface ExtractedMethod {
  readonly name: string;
  readonly kind: 'constructor' | 'method' | 'get' | 'set';
  readonly isStatic: boolean;
  readonly isPrivate: boolean;
  readonly line: number;
  /** Parameter names, in order (`a`, `{x}` as "{…}", `...rest` as "...rest"). */
  readonly params: ReadonlyArray<string>;
  /** True when the whole body is one `throw` statement: an abstract slot, or an operation the class refuses (the Liskov smell). */
  readonly throwsOnly: boolean;
  /** Fields of `this` this method reads or writes: the raw material of a cohesion count. */
  readonly fieldsUsed: ReadonlyArray<string>;
}

export interface ExtractedField {
  readonly name: string;
  readonly isPrivate: boolean;
  readonly line: number;
  /** A class named in `this.name = new X(...)` or `name = new X(...)`, when there is one. */
  readonly newOf: string | null;
}

export interface ExtractedClass {
  readonly name: string;
  readonly line: number;
  /** The `extends` target, when it is a plain name. */
  readonly parent: string | null;
  readonly methods: ReadonlyArray<ExtractedMethod>;
  readonly fields: ReadonlyArray<ExtractedField>;
  /** Classes this class constructs with `new`, in order of first appearance. */
  readonly creates: ReadonlyArray<string>;
}

export type Extracted = { readonly ok: true; readonly classes: ReadonlyArray<ExtractedClass> } | { readonly ok: false; readonly message: string; readonly line: number; readonly column: number };

const keyName = (key: unknown): { name: string; isPrivate: boolean } | null => {
  if (!isNode(key)) return null;
  if (key.type === 'Identifier') return { name: key['name'] as string, isPrivate: false };
  if (key.type === 'PrivateIdentifier') return { name: `#${key['name'] as string}`, isPrivate: true };
  if (key.type === 'Literal') return { name: String(key['value']), isPrivate: false };
  return null;
};

const lineOf = (n: Node): number => n.loc?.start.line ?? 0;

function paramText(p: Node): string {
  if (p.type === 'Identifier') return p['name'] as string;
  if (p.type === 'AssignmentPattern' && isNode(p['left'])) return paramText(p['left']);
  if (p.type === 'RestElement' && isNode(p['argument'])) return `...${paramText(p['argument'])}`;
  return p.type === 'ArrayPattern' ? '[…]' : '{…}';
}

/** `this.x` member names inside a node, not crossing into non-arrow functions (their `this` differs). */
function thisFields(node: Node, out: Set<string>): void {
  if (node.type === 'MemberExpression' && isNode(node['object']) && node['object'].type === 'ThisExpression' && node['computed'] !== true) {
    const k = keyName(node['property']);
    if (k !== null) out.add(k.name);
  }
  for (const c of children(node)) {
    if (c.type === 'FunctionExpression' || c.type === 'FunctionDeclaration' || c.type === 'ClassExpression' || c.type === 'ClassDeclaration') continue;
    thisFields(c, out);
  }
}

function newTargets(node: Node, out: string[]): void {
  if (node.type === 'NewExpression' && isNode(node['callee']) && node['callee'].type === 'Identifier') {
    const n = node['callee']['name'] as string;
    if (!out.includes(n)) out.push(n);
  }
  for (const c of children(node)) newTargets(c, out);
}

function newOfValue(v: unknown): string | null {
  return isNode(v) && v.type === 'NewExpression' && isNode(v['callee']) && v['callee'].type === 'Identifier' ? (v['callee']['name'] as string) : null;
}

function readClass(node: Node, name: string): ExtractedClass {
  const body = (node['body'] as Node)['body'] as Node[];
  const methods: ExtractedMethod[] = [];
  const fields = new Map<string, ExtractedField>();
  const addField = (f: ExtractedField): void => {
    const had = fields.get(f.name);
    if (had === undefined || (had.newOf === null && f.newOf !== null)) fields.set(f.name, had === undefined ? f : { ...had, newOf: f.newOf });
  };
  for (const m of body) {
    if (m.type === 'MethodDefinition') {
      const k = keyName(m['key']);
      if (k === null) continue;
      const used = new Set<string>();
      const fn = m['value'] as Node;
      thisFields(fn['body'] as Node, used);
      const stmts = (fn['body'] as Node)['body'] as Node[];
      methods.push({
        name: k.name,
        kind: m['kind'] as ExtractedMethod['kind'],
        isStatic: m['static'] === true,
        isPrivate: k.isPrivate,
        line: lineOf(m),
        params: (fn['params'] as Node[]).map(paramText),
        throwsOnly: stmts.length === 1 && stmts[0]?.type === 'ThrowStatement',
        fieldsUsed: [...used].sort(),
      });
      // Fields assigned in any method: `this.x = …`.
      const visit = (n: Node): void => {
        if (n.type === 'AssignmentExpression' && isNode(n['left']) && n['left'].type === 'MemberExpression' && isNode(n['left']['object']) && n['left']['object'].type === 'ThisExpression' && n['left']['computed'] !== true) {
          const fk = keyName(n['left']['property']);
          if (fk !== null) addField({ name: fk.name, isPrivate: fk.isPrivate, line: lineOf(n), newOf: newOfValue(n['right']) });
        }
        for (const c of children(n)) if (!(c.type === 'FunctionExpression' || c.type === 'FunctionDeclaration')) visit(c);
      };
      visit(fn['body'] as Node);
    } else if (m.type === 'PropertyDefinition' && m['static'] !== true) {
      const k = keyName(m['key']);
      if (k !== null) addField({ name: k.name, isPrivate: k.isPrivate, line: lineOf(m), newOf: newOfValue(m['value']) });
    }
  }
  const creates: string[] = [];
  newTargets(node['body'] as Node, creates);
  const sup = node['superClass'];
  return {
    name,
    line: lineOf(node),
    parent: isNode(sup) && sup.type === 'Identifier' ? (sup['name'] as string) : null,
    methods,
    fields: [...fields.values()],
    creates,
  };
}

/** Every class the code declares (`class X {}` or `const X = class {}`), in source order. */
export function extractClasses(source: string): Extracted {
  const parsed = parseLearner(source);
  if (!parsed.ok) return parsed;
  const out: ExtractedClass[] = [];
  const visit = (node: Node, bindingName: string | null): void => {
    if ((node.type === 'ClassDeclaration' || node.type === 'ClassExpression') && (isNode(node['id']) || bindingName !== null)) {
      const name = isNode(node['id']) ? (node['id']['name'] as string) : (bindingName ?? '');
      out.push(readClass(node, name));
    }
    if (node.type === 'VariableDeclarator' && isNode(node['id']) && node['id'].type === 'Identifier' && isNode(node['init'])) {
      visit(node['init'], node['id']['name'] as string);
      return;
    }
    for (const c of children(node)) visit(c, null);
  };
  visit(parsed.ast, null);
  return { ok: true, classes: out };
}

/** Function declarations at the top level, by name: how a harness finds `solve` or `simulate`. */
export function topLevelFunctions(source: string): ReadonlyArray<string> {
  const parsed = parseLearner(source);
  if (!parsed.ok) return [];
  return (parsed.ast['body'] as Node[]).flatMap((s) => {
    if (s.type === 'FunctionDeclaration' && isNode(s['id'])) return [s['id']['name'] as string];
    if (s.type === 'VariableDeclaration')
      return (s['declarations'] as Node[]).flatMap((d) => (isNode(d['id']) && d['id'].type === 'Identifier' && isNode(d['init']) && FUNCTION_TYPES.has(d['init'].type) ? [d['id']['name'] as string] : []));
    return [];
  });
}
