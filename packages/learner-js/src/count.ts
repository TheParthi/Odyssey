import { Edits, FUNCTION_TYPES, LOOP_TYPES, children, parseLearner, type Node } from './ast.js';

/** The name of the counting hook inside instrumented code. Learner code cannot declare it (checked). */
export const COUNT_HOOK = '__ody_count';

/**
 * The counting rule, stated once and shown to learners beside every count:
 * **one step per loop iteration and one per function call** (recursive calls included).
 * It is the same rule for the learner's code and for the reference listings, which is the only
 * reason two counts may be compared. It is not time, and it is not a complexity proof.
 */
export const COUNTING_RULE = 'One step for every loop iteration and every function call, including recursive calls.';

export type Instrumented = { readonly ok: true; readonly code: string } | { readonly ok: false; readonly message: string; readonly line: number; readonly column: number };

/** Instrument `source` so that every loop iteration and function call calls `__ody_count()`. */
export function instrumentCount(source: string): Instrumented {
  const parsed = parseLearner(source);
  if (!parsed.ok) return parsed;
  const reserved = reservedUse(source);
  if (reserved !== null) return reserved;
  const edits = new Edits();
  const hook = `${COUNT_HOOK}();`;
  const visit = (node: Node): void => {
    if (LOOP_TYPES.has(node.type)) {
      const body = node['body'] as Node;
      if (body.type === 'BlockStatement') edits.insert(body.start + 1, hook);
      else {
        edits.insert(body.start, `{${hook}`);
        edits.insert(body.end, '}');
      }
    } else if (FUNCTION_TYPES.has(node.type)) {
      const body = node['body'] as Node;
      if (body.type === 'BlockStatement') edits.insert(body.start + 1, hook);
      else {
        // An arrow with an expression body: `x => x + 1` becomes `x => (__ody_count(), x + 1)`.
        edits.insert(body.start, `(${COUNT_HOOK}(), `);
        edits.insert(body.end, ')');
      }
    }
    for (const c of children(node)) visit(c);
  };
  visit(parsed.ast);
  return { ok: true, code: edits.apply(source) };
}

/** Learner code that names a hook would corrupt the count or the trace, so it is refused plainly. */
export function reservedUse(source: string): Instrumented | null {
  const at = source.search(/__ody_/);
  if (at < 0) return null;
  const before = source.slice(0, at);
  const line = before.split('\n').length;
  return { ok: false, message: 'Names beginning with __ody_ are reserved by Odyssey for counting and tracing. Rename this one.', line, column: at - before.lastIndexOf('\n') };
}
