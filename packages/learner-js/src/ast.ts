import { parse as acornParse } from 'acorn';

/**
 * The learner's JavaScript, parsed.
 *
 * Odyssey parses with acorn (MIT, https://github.com/acornjs/acorn), a real ECMAScript parser.
 * Nothing in this package guesses at code with regular expressions: a step count or a trace is
 * only as honest as the parse under it.
 */

/** An ESTree node, loosely typed: this package walks every node kind generically. */
export interface Node {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly loc?: { readonly start: { readonly line: number; readonly column: number } };
  readonly [key: string]: unknown;
}

export type ParseResult =
  | { readonly ok: true; readonly ast: Node }
  | { readonly ok: false; readonly message: string; readonly line: number; readonly column: number };

/** The ECMAScript version learners write. Stated, so an error about newer syntax is explainable. */
export const ECMA_VERSION = 2022;

export function parseLearner(source: string): ParseResult {
  try {
    const ast = acornParse(source, { ecmaVersion: ECMA_VERSION, sourceType: 'script', locations: true }) as unknown as Node;
    return { ok: true, ast };
  } catch (e) {
    const err = e as Error & { loc?: { line: number; column: number } };
    return {
      ok: false,
      // acorn appends "(line:column)"; the position is returned as numbers instead.
      message: err.message.replace(/\s*\(\d+:\d+\)$/, ''),
      line: err.loc?.line ?? 1,
      column: (err.loc?.column ?? 0) + 1,
    };
  }
}

export function isNode(v: unknown): v is Node {
  return typeof v === 'object' && v !== null && typeof (v as { type?: unknown }).type === 'string';
}

/** The child nodes of a node, in source order. */
export function children(node: Node): Node[] {
  const out: Node[] = [];
  for (const key of Object.keys(node)) {
    if (key === 'loc') continue;
    const v = node[key];
    if (Array.isArray(v)) {
      for (const x of v) if (isNode(x)) out.push(x);
    } else if (isNode(v)) out.push(v);
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Every name a binding pattern declares: `a`, `{ a, b: c }`, `[a, ...rest]`, `a = 1`. */
export function patternNames(p: unknown): string[] {
  if (!isNode(p)) return [];
  switch (p.type) {
    case 'Identifier':
      return [p['name'] as string];
    case 'ObjectPattern':
      return (p['properties'] as Node[]).flatMap((prop) => (prop.type === 'RestElement' ? patternNames(prop['argument']) : patternNames(prop['value'])));
    case 'ArrayPattern':
      return (p['elements'] as Array<Node | null>).flatMap((el) => patternNames(el));
    case 'AssignmentPattern':
      return patternNames(p['left']);
    case 'RestElement':
      return patternNames(p['argument']);
    default:
      return [];
  }
}

export const FUNCTION_TYPES: ReadonlySet<string> = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
export const LOOP_TYPES: ReadonlySet<string> = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement']);

/** Text insertions at source offsets, applied in one pass. Same-offset inserts keep their order. */
export class Edits {
  private readonly list: Array<{ pos: number; text: string; seq: number }> = [];
  insert(pos: number, text: string): void {
    this.list.push({ pos, text, seq: this.list.length });
  }
  /** A closer that belongs inside whatever else ends at the same place (a brace added round the statement). */
  closeInner(pos: number, text: string): void {
    this.list.push({ pos, text, seq: -1 - this.list.length });
  }
  apply(source: string): string {
    const sorted = [...this.list].sort((a, b) => a.pos - b.pos || a.seq - b.seq);
    let out = '';
    let last = 0;
    for (const e of sorted) {
      out += source.slice(last, e.pos) + e.text;
      last = e.pos;
    }
    return out + source.slice(last);
  }
}
