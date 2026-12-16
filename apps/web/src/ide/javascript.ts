import { javascript, javascriptLanguage, scopeCompletionSource } from '@codemirror/lang-javascript';
import { linter, type Diagnostic } from '@codemirror/lint';
import type { Extension } from '@codemirror/state';
import { parseLearner } from '@odyssey/learner-js';

/**
 * JavaScript in the editor: the grammar and completions of @codemirror/lang-javascript (MIT),
 * completion of the built-ins a solution can really use, and live syntax errors from the same
 * parser (acorn, via learner-js) that the judge and the tracer use — so the red mark in the
 * editor and the error after Run always agree.
 */

/** The built-ins offered for completion: the ones that exist in the worker the code runs in. */
const BUILTINS = { Math, Array, Map, Set, WeakMap, JSON, Number, String, Object, BigInt, Boolean, Symbol, Infinity, NaN, console };

export function syntaxDiagnostics(source: string): Diagnostic[] {
  const r = parseLearner(source);
  if (r.ok) return [];
  const lines = source.split('\n');
  let from = 0;
  for (let i = 0; i < r.line - 1 && i < lines.length; i++) from += (lines[i]?.length ?? 0) + 1;
  from = Math.min(source.length, from + Math.max(0, r.column - 1));
  const to = Math.min(source.length, from + 1);
  return [{ from, to, severity: 'error', message: `${r.message} (line ${String(r.line)}, column ${String(r.column)})`, source: 'JavaScript parser' }];
}

export function javascriptSupport(): Extension {
  return [
    javascript(),
    javascriptLanguage.data.of({ autocomplete: scopeCompletionSource(BUILTINS) }),
    linter((view) => syntaxDiagnostics(view.state.doc.toString()), { delay: 400 }),
  ];
}
