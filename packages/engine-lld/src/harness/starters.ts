/**
 * The Java and C++ starters for an LLD problem, generated from its contract so they cannot drift
 * from the operations the scenarios send.
 *
 * A starter is the entry file only (`Simulation.java` / `simulation.cpp`): it compiles with the
 * harness, reads nothing and claims nothing. Each operation is a branch that names its fields with
 * the accessor that reads them, says what it must do, and stops with "TODO: <op>" until the learner
 * writes it, so running the starter fails every scenario honestly. The class design is the
 * learner's own; the contract's class list is only offered as a hint in a comment.
 */

import type { LldContract } from '../contract.js';
import { LLD_HARNESS, type HarnessFile } from './index.js';

export type CompiledLanguage = 'java' | 'cpp' | 'python';

interface Field {
  readonly name: string;
  readonly optional: boolean;
  readonly type: string;
}

/** Splits "a: number, b: { x: string, y: string[] }, c?: string (note, with comma)" at top-level commas. */
export function parseFields(fields: string): Field[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of fields) {
    if ('([{'.includes(ch)) depth += 1;
    if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim() !== '') parts.push(cur);
  const out: Field[] = [];
  for (const raw of parts) {
    const m = /^\s*(\w+)(\?)?\s*:\s*(.*)$/s.exec(raw);
    if (m === null) {
      // Text that continues the previous field's note (a comma inside prose): keep it with that field.
      const prev = out.pop();
      if (prev !== undefined) out.push({ ...prev, type: `${prev.type},${raw}` });
      continue;
    }
    out.push({ name: m[1] ?? '', optional: m[2] === '?', type: (m[3] ?? '').trim() });
  }
  return out;
}

/** How to read a field in each language, from its stated type. */
function accessor(f: Field, lang: CompiledLanguage): string {
  const t = f.type.toLowerCase();
  const q = `"${f.name}"`;
  const call = (java: string, cpp: string): string => (lang === 'java' ? `o.${java}(${q})` : lang === 'cpp' ? `o.${cpp}(${q})` : `o[${q}]`);
  let read: string;
  if (/^string\[\]/.test(t)) read = call('strings', 'strings');
  else if (/^number\[\]/.test(t)) read = call('nums', 'nums');
  else if (/^number/.test(t)) read = /whole|integer/.test(t) ? call('num', 'num') : `${call('num', 'num')} (or ${call('dbl', 'dbl')} if it can be fractional)`;
  else if (/^boolean/.test(t)) read = call('bool', 'boolean');
  else if (/^\{/.test(t)) read = call('obj', 'obj');
  else if (lang === 'python') read = call('', '');
  else if (/^array of/.test(t)) read = lang === 'java' ? `o.list(${q}), each item a Map (or read it with new Op(item))` : `o.objs(${q})`;
  else if (/^object/.test(t)) read = call('raw', 'raw');
  else read = call('str', 'str');
  const nullable = /\bor null\b/.test(t);
  if (f.optional || nullable) read = lang === 'python' ? `o.get(${q}) (None when absent)` : `${read}, after checking o.has(${q})`;
  return read;
}

const commentLines = (text: string, indent: string): string[] => {
  // Keeps comments readable in the editor: wraps at about 100 columns on spaces.
  const words = text.split(/\s+/).filter((w) => w !== '');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur !== '' && indent.length + 3 + cur.length + 1 + w.length > 100) {
      lines.push(`${indent}// ${cur}`);
      cur = w;
    } else cur = cur === '' ? w : `${cur} ${w}`;
  }
  if (cur !== '') lines.push(`${indent}// ${cur}`);
  return lines;
};

const REFUSAL_PREFIX = /^Throw an Error whose message contains the stated text:\s*/;

/** The starter entry file for one problem in one language. */
export function lldStarter(contract: LldContract, lang: CompiledLanguage): HarnessFile {
  const refusals = contract.refusal.replace(REFUSAL_PREFIX, '');
  const head = [
    ...commentLines(`To refuse an invalid script, ${LLD_HARNESS[lang].refuseHow} The message must contain the stated text: ${refusals}`, ''),
    ...commentLines(`A starting point for your classes, which you may ignore: ${contract.classes.join(', ')}.`, ''),
  ];
  const branch = (op: LldContract['ops'][number], indent: string): string[] => {
    const fields = parseFields(op.fields);
    return [
      ...fields.map((f) => `${indent}// ${f.name}: ${f.type} → ${accessor(f, lang)}`),
      ...commentLines(op.does, indent),
      lang === 'java' ? `${indent}throw new UnsupportedOperationException("TODO: ${op.op}");` : lang === 'cpp' ? `${indent}odyssey::refuse("TODO: ${op.op}");` : `${indent}raise NotImplementedError("TODO: ${op.op}")`,
    ];
  };

  if (lang === 'java') {
    const lines = [
      'import java.util.ArrayList;',
      'import java.util.List;',
      '',
      ...head,
      'public class Simulation {',
      '  /** Runs one scenario script and returns one output line per operation, in order. */',
      '  public static List<String> simulate(List<Op> script) {',
      '    List<String> out = new ArrayList<>();',
      '    for (Op o : script) {',
      '      switch (o.op) {',
      ...contract.ops.flatMap((op) => [`        case "${op.op}":`, ...branch(op, '          ')]),
      '        default:',
      '          throw new IllegalArgumentException("Unknown operation " + o.op);',
      '      }',
      '    }',
      '    return out;',
      '  }',
      '}',
      '',
    ];
    return { name: LLD_HARNESS.java.entryFile, content: lines.join('\n') };
  }
  if (lang === 'python') {
    const py = (l: string): string => l.replace(/^(\s*)\/\/ /, '$1# ');
    const pyLines = [
      'from odyssey import refuse  # noqa: F401',
      '',
      ...head.map(py),
      '',
      '',
      'def simulate(script):',
      '    """Runs one scenario script and returns one output line per operation, in order."""',
      '    out = []',
      '    for o in script:',
      ...contract.ops.flatMap((op, i) => [`        ${i === 0 ? 'if' : 'elif'} o["op"] == "${op.op}":`, ...branch(op, '            ').map(py)]),
      '        else:',
      '            raise ValueError("Unknown operation " + str(o["op"]))',
      '    return out',
      '',
    ];
    return { name: LLD_HARNESS.python.entryFile, content: pyLines.join('\n') };
  }
  const lines = [
    '#include <string>',
    '#include <vector>',
    '',
    '#include "odyssey.hpp"',
    '',
    ...head,
    '',
    '// Runs one scenario script and returns one output line per operation, in order.',
    'std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {',
    '  std::vector<std::string> out;',
    '  for (const odyssey::Op& o : script) {',
    ...contract.ops.flatMap((op, i) => [`    ${i === 0 ? 'if' : '} else if'} (o.op == "${op.op}") {`, ...branch(op, '      ')]),
    '    } else {',
    '      odyssey::refuse("Unknown operation " + o.op);',
    '    }',
    '  }',
    '  return out;',
    '}',
    '',
  ];
  return { name: LLD_HARNESS.cpp.entryFile, content: lines.join('\n') };
}
