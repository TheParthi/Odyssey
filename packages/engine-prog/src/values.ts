import type { Stmt } from './ast.js';

/** An Ody runtime value. Deliberately small: every one of these is teachable in a sentence. */
export type Value =
  | { readonly t: 'none' }
  | { readonly t: 'bool'; readonly v: boolean }
  | { readonly t: 'num'; readonly v: number }
  | { readonly t: 'str'; readonly v: string }
  | { readonly t: 'list'; readonly v: Value[] }
  | { readonly t: 'dict'; readonly v: Map<string, Value> }
  | {
      readonly t: 'fn';
      readonly name: string;
      readonly params: ReadonlyArray<string>;
      readonly body: ReadonlyArray<Stmt>;
      readonly closure: Scope;
      /** Set when the function is a method, so `self` is bound. */
      readonly self?: Value;
    }
  | { readonly t: 'builtin'; readonly name: string; readonly arity: readonly [number, number] }
  | {
      readonly t: 'class';
      readonly name: string;
      readonly methods: Map<string, Extract<Value, { t: 'fn' }>>;
      readonly base: Extract<Value, { t: 'class' }> | null;
    }
  | {
      readonly t: 'object';
      readonly cls: Extract<Value, { t: 'class' }>;
      readonly fields: Map<string, Value>;
    };

export const NONE: Value = { t: 'none' };
export const bool = (v: boolean): Value => ({ t: 'bool', v });
export const num = (v: number): Value => ({ t: 'num', v });
export const str = (v: string): Value => ({ t: 'str', v });

/** A lexical scope. A chain of these is the thing a debugger shows as "variables in scope". */
export class Scope {
  readonly vars = new Map<string, Value>();

  constructor(readonly parent: Scope | null = null) {}

  get(name: string): Value | undefined {
    return this.vars.get(name) ?? this.parent?.get(name);
  }

  has(name: string): boolean {
    return this.vars.has(name) || (this.parent?.has(name) ?? false);
  }

  /** Assignment writes where the name already lives, or here if it is new. */
  set(name: string, value: Value): void {
    let scope: Scope | null = this;
    while (scope !== null) {
      if (scope.vars.has(name)) {
        scope.vars.set(name, value);
        return;
      }
      scope = scope.parent;
    }
    this.vars.set(name, value);
  }

  declare(name: string, value: Value): void {
    this.vars.set(name, value);
  }
}

/** How a value is written when a learner prints it. */
export function repr(v: Value, depth = 0): string {
  if (depth > 6) return '…';
  switch (v.t) {
    case 'none':
      return 'None';
    case 'bool':
      return v.v ? 'True' : 'False';
    case 'num':
      return Number.isInteger(v.v) ? String(v.v) : String(v.v);
    case 'str':
      return depth === 0 ? v.v : JSON.stringify(v.v);
    case 'list':
      return `[${v.v.map((x) => repr(x, depth + 1)).join(', ')}]`;
    case 'dict':
      return `{${[...v.v.entries()].map(([k, x]) => `${JSON.stringify(k)}: ${repr(x, depth + 1)}`).join(', ')}}`;
    case 'fn':
      return `<function ${v.name}>`;
    case 'builtin':
      return `<builtin ${v.name}>`;
    case 'class':
      return `<class ${v.name}>`;
    case 'object':
      return `<${v.cls.name} object>`;
  }
}

/** The type name a learner sees in an error message. */
export function typeName(v: Value): string {
  switch (v.t) {
    case 'none':
      return 'None';
    case 'bool':
      return 'boolean';
    case 'num':
      return 'number';
    case 'str':
      return 'text';
    case 'list':
      return 'list';
    case 'dict':
      return 'dictionary';
    case 'fn':
    case 'builtin':
      return 'function';
    case 'class':
      return 'class';
    case 'object':
      return v.cls.name;
  }
}

/** Ody's truthiness, which is deliberately the same shape as Python's. */
export function truthy(v: Value): boolean {
  switch (v.t) {
    case 'none':
      return false;
    case 'bool':
      return v.v;
    case 'num':
      return v.v !== 0;
    case 'str':
      return v.v.length > 0;
    case 'list':
      return v.v.length > 0;
    case 'dict':
      return v.v.size > 0;
    default:
      return true;
  }
}

export function equal(a: Value, b: Value): boolean {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case 'none':
      return true;
    case 'bool':
    case 'num':
    case 'str':
      return a.v === (b as typeof a).v;
    case 'list': {
      const other = (b as typeof a).v;
      return a.v.length === other.length && a.v.every((x, i) => equal(x, other[i] ?? NONE));
    }
    case 'dict': {
      const other = (b as typeof a).v;
      if (a.v.size !== other.size) return false;
      for (const [k, x] of a.v) {
        const y = other.get(k);
        if (y === undefined || !equal(x, y)) return false;
      }
      return true;
    }
    default:
      return a === b;
  }
}

/** A JSON-safe snapshot of a value, for crossing the worker boundary and for the inspector. */
export type Snap =
  | { readonly t: 'none' | 'bool' | 'num' | 'str'; readonly text: string }
  | { readonly t: 'list'; readonly text: string; readonly items: ReadonlyArray<Snap> }
  | {
      readonly t: 'dict';
      readonly text: string;
      readonly entries: ReadonlyArray<readonly [string, Snap]>;
    }
  | {
      readonly t: 'object';
      readonly text: string;
      readonly cls: string;
      readonly fields: ReadonlyArray<readonly [string, Snap]>;
    }
  | { readonly t: 'callable'; readonly text: string };

/**
 * The default nesting a snapshot carries. Three levels is plenty for the debugger's variable
 * inspector, which is what this was written for, and shallow enough that a deeply recursive
 * structure cannot exhaust memory while being rendered.
 */
export const SNAP_DEPTH = 3;

/**
 * `limit` exists because a snapshot is not only for display.
 *
 * `@odyssey/engine-http` reads a handler's return value back out of a snapshot as data, and a
 * response body nests deeper than an inspector row ever needs to. Passing a larger limit is
 * explicit; beyond it the node becomes `callable`, which readers treat as "not data" and
 * refuse. **Truncation is always visible — never a value that merely looks shallower.**
 */
export function snap(v: Value, depth = 0, limit: number = SNAP_DEPTH): Snap {
  if (depth > limit) return { t: 'callable', text: '…' };
  // Leaf text is computed directly rather than through `repr`'s depth cap. Routing it through
  // `repr` meant a string nested more than six deep snapshotted as the literal text `…`: a
  // value silently replaced by an ellipsis, which the inspector then showed as the value.
  switch (v.t) {
    case 'none':
      return { t: 'none', text: 'None' };
    case 'bool':
      return { t: 'bool', text: v.v ? 'True' : 'False' };
    case 'num':
      return { t: 'num', text: String(v.v) };
    case 'str':
      return { t: 'str', text: JSON.stringify(v.v) };
    case 'list':
      return {
        t: 'list',
        text: repr(v, depth === 0 ? 1 : depth),
        items: v.v.map((x) => snap(x, depth + 1, limit)),
      };
    case 'dict':
      return {
        t: 'dict',
        text: repr(v, depth === 0 ? 1 : depth),
        entries: [...v.v.entries()].map(([k, x]) => [k, snap(x, depth + 1, limit)] as const),
      };
    case 'object':
      return {
        t: 'object',
        text: repr(v, depth === 0 ? 1 : depth),
        cls: v.cls.name,
        fields: [...v.fields.entries()].map(([k, x]) => [k, snap(x, depth + 1, limit)] as const),
      };
    default:
      return { t: 'callable', text: repr(v, depth === 0 ? 1 : depth) };
  }
}
