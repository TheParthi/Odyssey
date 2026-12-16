import { Edits, FUNCTION_TYPES, LOOP_TYPES, children, isNode, parseLearner, patternNames, type Node } from './ast.js';
import { reservedUse, type Instrumented } from './count.js';

/** The name of the step hook inside instrumented code. */
export const STEP_HOOK = '__ody_step';
/** Called on entering and leaving each of the learner's functions, so a step knows the call stack. */
export const ENTER_HOOK = '__ody_enter';
export const LEAVE_HOOK = '__ody_leave';

/** The most variables one step shows: the innermost ones, so a deep program stays readable. */
export const MAX_VARS_PER_STEP = 16;

interface Binding {
  readonly name: string;
  /** `let`, `const` and `class` are unreadable before their declaration (the temporal dead zone). */
  readonly lexical: boolean;
  /** Where the declaration ends; a lexical binding is offered only to statements after it. */
  readonly declaredAt: number;
}

interface Scope {
  readonly bindings: Binding[];
  /** True for a function scope that has its own `this` worth showing (a class method or constructor). */
  readonly method: boolean;
  readonly isFunction: boolean;
}

/**
 * Instrument `source` so that, before every statement runs, `__ody_step(line, getters)` is called
 * with the line number and one getter per variable in scope at that point.
 *
 * The getters are closures, so they read the variables' real values at that moment; the runtime
 * calls each inside try/catch, which is what keeps a variable in its temporal dead zone from
 * crashing the learner's program. Nothing here evaluates anything itself.
 *
 * The instrumentation inserts text without adding line breaks, so line numbers in errors and in
 * the steps are the learner's own.
 */
export function instrumentTrace(source: string): Instrumented {
  const parsed = parseLearner(source);
  if (!parsed.ok) return parsed;
  const reserved = reservedUse(source);
  if (reserved !== null) return reserved;
  const edits = new Edits();
  const scopes: Scope[] = [];

  const visible = (at: number): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (let i = scopes.length - 1; i >= 0; i--) {
      const s = scopes[i];
      if (s === undefined) continue;
      for (let j = s.bindings.length - 1; j >= 0; j--) {
        const b = s.bindings[j];
        if (b === undefined || seen.has(b.name)) continue;
        if (b.lexical && b.declaredAt > at) continue;
        seen.add(b.name);
        out.push(b.name);
      }
    }
    return out.slice(0, MAX_VARS_PER_STEP).reverse();
  };

  const inMethod = (): boolean => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const s = scopes[i];
      if (s?.isFunction === true) return s.method;
    }
    return false;
  };

  const stepText = (stmt: Node): string => {
    const line = stmt.loc?.start.line ?? 0;
    const names = visible(stmt.start);
    const getters = names.map((n) => `[${JSON.stringify(n)},()=>${n}]`);
    if (inMethod()) getters.unshift('["this",()=>this]');
    return `${STEP_HOOK}(${String(line)},[${getters.join(',')}]);`;
  };

  /** A statement that is about to be instrumented in a list: step before it. */
  const SKIP = new Set(['FunctionDeclaration', 'ClassDeclaration', 'EmptyStatement']);

  const stepBefore = (stmt: Node): void => {
    if (!SKIP.has(stmt.type)) edits.insert(stmt.start, stepText(stmt));
  };

  /** A single-statement body (`if (a) x();`): wrapped in braces with its step. */
  const wrapBody = (stmt: Node | null | undefined): void => {
    if (!isNode(stmt) || stmt.type === 'BlockStatement' || SKIP.has(stmt.type)) return;
    edits.insert(stmt.start, `{${stepText(stmt)}`);
    edits.insert(stmt.end, '}');
  };

  const lexicalIn = (stmts: ReadonlyArray<Node>): Binding[] => {
    const out: Binding[] = [];
    for (const s of stmts) {
      if (s.type === 'VariableDeclaration' && s['kind'] !== 'var') {
        for (const d of s['declarations'] as Node[]) for (const n of patternNames(d['id'])) out.push({ name: n, lexical: true, declaredAt: s.end });
      }
      // Declared functions and classes are not shown as variables: their "value" is code,
      // and listing `solve` at every step would bury the data the learner is watching.
    }
    return out;
  };

  /** `var` declarations anywhere in a function body, not crossing into nested functions. */
  const hoistedVars = (node: Node, out: Binding[]): void => {
    for (const c of children(node)) {
      if (FUNCTION_TYPES.has(c.type) || c.type === 'ClassDeclaration' || c.type === 'ClassExpression') continue;
      if (c.type === 'VariableDeclaration' && c['kind'] === 'var') {
        for (const d of c['declarations'] as Node[]) for (const n of patternNames(d['id'])) out.push({ name: n, lexical: false, declaredAt: c.start });
      }
      hoistedVars(c, out);
    }
  };

  const withScope = (scope: Scope, f: () => void): void => {
    scopes.push(scope);
    try {
      f();
    } finally {
      scopes.pop();
    }
  };

  const visitList = (stmts: ReadonlyArray<Node>): void => {
    for (const s of stmts) {
      stepBefore(s);
      visit(s);
    }
  };

  /** The name a function is known by in the source: its own, or what it is assigned to. */
  const functionName = (node: Node, parent?: Node): string => {
    const named = (x: unknown): string | null => (isNode(x) && (x.type === 'Identifier' || x.type === 'PrivateIdentifier') ? (x['name'] as string) : null);
    return named(node['id']) ?? (parent === undefined ? null : parent.type === 'VariableDeclarator' ? named(parent['id']) : parent.type === 'MethodDefinition' || parent.type === 'Property' ? named(parent['key']) : parent.type === 'AssignmentExpression' ? named(parent['left']) : null) ?? '(anonymous)';
  };

  const visit = (node: Node, parent?: Node): void => {
    if (node.type === 'Program') {
      const body = node['body'] as Node[];
      const bindings = lexicalIn(body);
      hoistedVars(node, bindings);
      withScope({ bindings, method: false, isFunction: true }, () => visitList(body));
      return;
    }
    if (FUNCTION_TYPES.has(node.type)) {
      const params = (node['params'] as Node[]).flatMap((p) => patternNames(p)).map((name) => ({ name, lexical: false, declaredAt: node.start }));
      const isMethod = node.type === 'FunctionExpression' && parent?.type === 'MethodDefinition' && parent['static'] !== true;
      const body = node['body'] as Node;
      // A named function expression can see its own name.
      if (node.type === 'FunctionExpression' && isNode(node['id'])) params.unshift({ name: node['id']['name'] as string, lexical: false, declaredAt: node.start });
      // An arrow has no `this` of its own: it shows the enclosing method's, if there is one.
      const scope: Scope = { bindings: params, method: node.type === 'ArrowFunctionExpression' ? inMethod() : isMethod, isFunction: true };
      withScope(scope, () => {
        if (body.type === 'BlockStatement') {
          const stmts = body['body'] as Node[];
          hoistedVars(body, scope.bindings);
          scope.bindings.push(...lexicalIn(stmts));
          // A generator or async function is suspended mid-body, so it gets no frame: the stack would be wrong.
          const framed = node['async'] !== true && node['generator'] !== true;
          if (framed) {
            const args = (node['params'] as Node[]).flatMap((p) => patternNames(p)).map((n) => `[${JSON.stringify(n)},()=>${n}]`);
            edits.insert(body.start + 1, `${ENTER_HOOK}(${JSON.stringify(functionName(node, parent))},[${args.join(',')}]);try{`);
          }
          visitList(stmts);
          // Inserted after the body was visited, so it lands after any brace a last statement added here.
          if (framed) edits.insert(body.end - 1, `}finally{${LEAVE_HOOK}()}`);
        } else {
          // `const depth = (n) => …` is a helper like any other: given a body, so it has a frame and
          // a step. An arrow written in place (a sort comparator) is left alone.
          const name = functionName(node, parent);
          const framed = node['async'] !== true && name !== '(anonymous)';
          // The arrow token is the last `=>` before the body that is not inside a comment.
          const head = source.slice(node.start, body.start).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, (c) => ' '.repeat(c.length));
          if (framed) {
            const args = (node['params'] as Node[]).flatMap((p) => patternNames(p)).map((n) => `[${JSON.stringify(n)},()=>${n}]`);
            edits.insert(node.start + head.lastIndexOf('=>') + 2, `{${ENTER_HOOK}(${JSON.stringify(name)},[${args.join(',')}]);try{${stepText(body)}return(`);
          }
          visit(body, node);
          if (framed) edits.closeInner(node.end, `)}finally{${LEAVE_HOOK}()}}`);
        }
      });
      return;
    }
    if (node.type === 'BlockStatement' || node.type === 'StaticBlock') {
      const stmts = node['body'] as Node[];
      withScope({ bindings: lexicalIn(stmts), method: false, isFunction: false }, () => visitList(stmts));
      return;
    }
    if (node.type === 'SwitchStatement') {
      visit(node['discriminant'] as Node, node);
      const cases = node['cases'] as Node[];
      const all = cases.flatMap((c) => c['consequent'] as Node[]);
      withScope({ bindings: lexicalIn(all), method: false, isFunction: false }, () => {
        for (const c of cases) {
          if (isNode(c['test'])) visit(c['test'], c);
          visitList(c['consequent'] as Node[]);
        }
      });
      return;
    }
    if (node.type === 'CatchClause') {
      const bindings = patternNames(node['param']).map((name) => ({ name, lexical: false, declaredAt: node.start }));
      withScope({ bindings, method: false, isFunction: false }, () => visit(node['body'] as Node, node));
      return;
    }
    if (LOOP_TYPES.has(node.type)) {
      const head = node.type === 'ForStatement' ? node['init'] : node['left'];
      const bindings: Binding[] = [];
      if (isNode(head) && head.type === 'VariableDeclaration' && head['kind'] !== 'var') {
        for (const d of head['declarations'] as Node[]) for (const n of patternNames(d['id'])) bindings.push({ name: n, lexical: false, declaredAt: node.start });
      }
      withScope({ bindings, method: false, isFunction: false }, () => {
        wrapBody(node['body'] as Node);
        for (const c of children(node)) visit(c, node);
      });
      return;
    }
    if (node.type === 'IfStatement') {
      wrapBody(node['consequent'] as Node);
      wrapBody(node['alternate'] as Node | null);
    }
    // A labelled loop keeps its label next to the loop, or `continue label` would break.
    for (const c of children(node)) visit(c, node);
  };

  visit(parsed.ast);
  return { ok: true, code: edits.apply(source) };
}
