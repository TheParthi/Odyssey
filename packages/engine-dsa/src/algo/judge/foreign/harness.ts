import { CPP_JSON_IO, CPP_JSON_TYPE, JAVA_JSON_IO } from './json-io.js';
import { namedTypes, type Design, type NodeField, type RecordField, type Scalar, type Signature, type TypeNode } from './signature.js';

/**
 * The hidden programs that run a learner's C++ or Java `solve` on one input and print its answer.
 *
 * Input travels as a token text built here from the problem's parsed input (`encodeInput`). It is a
 * faithful copy of the data, read the same way by both languages:
 * - a whole number or decimal as itself (Infinity, -Infinity, NaN by name); a boolean as 1 or 0;
 * - a string as its length, one space, then exactly that many characters — length in UTF-8 bytes
 *   for C++, in UTF-16 units for Java (what each language's string counts);
 * - a nullable value (or a key that may be missing) as 0, or 1 and the value;
 * - a list as its length then its items; a record as its fields in order; a level-order tree as its
 *   list; a node as its index in that node type's table (or -1);
 * - node tables come first, one per node type: the count, then each node's fields in order
 *   (pointers as indices, a list of children as its count then indices).
 * The harness turns that data into the learner's types (structs, TreeNode, node pointers).
 *
 * The answer is printed as JSON after a marker line, so anything the learner prints before it is
 * kept apart and shown as their own output. The judge reads that JSON and compares it through the
 * problem's own `format`, exactly as for JavaScript.
 *
 * C++ goes to the compiler as one file, main.cpp: a prelude (headers, `using namespace std`, the
 * problem's structs), then the learner's code under `#line 1 "solution.cpp"`, then the harness under
 * its own `#line`, so every compiler message names the learner's own line. Java is four files:
 * Solution.java (the learner's), Types.java (the problem's classes), Main.java and In.java
 * (Odyssey's reader, since TeaVM has no Scanner).
 */

import { CPP_ODY, javaOdy } from './ody-runtime.js';
import { rewrite } from './rewriter.js';

export type TraceMode = 'judge' | 'trace' | 'count';

export const RESULT_MARKER = '@@ODYSSEY-RESULT@@';
export const CPP_SOLUTION_FILE = 'solution.cpp';
export const JAVA_SOLUTION_FILE = 'Solution.java';
export type Lang = 'cpp' | 'java' | 'python';

type Rec = Extract<TypeNode, { kind: 'record' }>;
type Nd = Extract<TypeNode, { kind: 'node' }>;
type Obj = Record<string, unknown>;

/* ================================================================ type helpers */

/** A short unique key per type, used in generated function names. */
export function typeKey(t: TypeNode): string {
  switch (t.kind) {
    case 'scalar':
      return t.of[0] ?? 'x';
    case 'opt':
      return `o${t.of[0] ?? 'x'}`;
    case 'list':
      return `L${typeKey(t.of)}_`;
    case 'record':
      return `R${t.name}`;
    case 'tree':
      return `T${t.of[0] ?? 'x'}`;
    case 'node':
      return `N${t.name}`;
    case 'json':
      return 'J';
  }
}

/** Every distinct type reachable from the signature (inner types first). */
function allTypes(sig: Signature): TypeNode[] {
  const out = new Map<string, TypeNode>();
  const visit = (t: TypeNode): void => {
    if (t.kind === 'list') visit(t.of);
    if (t.kind === 'record') for (const f of t.fields) visit(f.type);
    if (t.kind === 'node') for (const f of t.fields) if (f.type !== null) visit(f.type);
    if (t.kind === 'tree') visit({ kind: 'opt', of: t.of });
    if (!out.has(typeKey(t))) out.set(typeKey(t), t);
  };
  for (const p of sig.params) visit(p.type);
  if (sig.design === undefined) visit(sig.returns);
  for (const o of sig.design?.ops ?? []) {
    for (const a of o.args) visit(a.type);
    if (o.returns !== null) visit(o.returns);
  }
  for (const n of namedTypes(sig)) if (n.kind === 'node') visit(n);
  return [...out.values()];
}

const usesJson = (sig: Signature): boolean => allTypes(sig).some((t) => t.kind === 'json');

const nodeTypes = (sig: Signature): Nd[] => namedTypes(sig).filter((t): t is Nd => t.kind === 'node');

/* ================================================================ encoding */

const utf8Length = (s: string): number => new TextEncoder().encode(s).length;

function num(v: unknown): string {
  const x = Number(v);
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return 'Infinity';
  if (x === -Infinity) return '-Infinity';
  return String(x);
}

/** Node objects of every node type, numbered in the order they are first reached. */
class NodeTables {
  readonly index = new Map<object, number>();
  readonly list = new Map<string, Obj[]>();
  constructor(private readonly sig: Signature) {}
  private typeOf(name: string): Nd {
    const t = nodeTypes(this.sig).find((n) => n.name === name);
    if (t === undefined) throw new Error(`no node type ${name}`);
    return t;
  }
  add(t: Nd, v: unknown): void {
    if (v === null || v === undefined || typeof v !== 'object' || this.index.has(v)) return;
    const rows = this.list.get(t.name) ?? [];
    this.index.set(v, rows.length);
    rows.push(v as Obj);
    this.list.set(t.name, rows);
    for (const f of t.fields) {
      const x = (v as Obj)[f.key];
      if (f.pointer === 'one') this.add(t, x);
      else if (f.pointer === 'many' && Array.isArray(x)) for (const c of x) this.add(t, c);
      else if (f.type !== null) this.walk(f.type, x);
    }
  }
  walk(t: TypeNode, v: unknown): void {
    if (v === null || v === undefined) return;
    if (t.kind === 'node') this.add(this.typeOf(t.name), v);
    else if (t.kind === 'list' && Array.isArray(v)) for (const x of v) this.walk(t.of, x);
    else if (t.kind === 'record') for (const f of t.fields) this.walk(f.type, t.tuple ? (v as unknown[])[Number(f.key)] : (v as Obj)[f.key]);
  }
}

function enc(t: TypeNode, v: unknown, lang: Lang, nodes: NodeTables, out: string[]): void {
  switch (t.kind) {
    case 'scalar':
      if (t.of === 'bool') out.push(v === true ? '1' : '0');
      else if (t.of === 'string') {
        const s = String(v);
        out.push(`${String(lang === 'cpp' ? utf8Length(s) : lang === 'python' ? [...s].length : s.length)} ${s}`);
      } else out.push(num(v));
      return;
    case 'opt':
      if (v === null || v === undefined) out.push('0');
      else {
        out.push('1');
        enc({ kind: 'scalar', of: t.of }, v, lang, nodes, out);
      }
      return;
    case 'list':
    case 'tree': {
      const list = v as unknown[];
      out.push(String(list.length));
      const of: TypeNode = t.kind === 'list' ? t.of : { kind: 'opt', of: t.of };
      for (const x of list) enc(of, x, lang, nodes, out);
      return;
    }
    case 'record':
      for (const f of t.fields) enc(f.type, t.tuple ? (v as unknown[])[Number(f.key)] : (v as Obj)[f.key], lang, nodes, out);
      return;
    case 'json': {
      const s = JSON.stringify(v ?? null);
      out.push(`${String(lang === 'cpp' ? utf8Length(s) : lang === 'python' ? [...s].length : s.length)} ${s}`);
      return;
    }
    case 'node':
      out.push(v === null || v === undefined ? '-1' : String(nodes.index.get(v as object) ?? -1));
      return;
  }
}

/** The input text (stdin for C++, the In reader's text for Java) for one parsed input. */
export function encodeInput(sig: Signature, input: Readonly<Record<string, unknown>>, lang: Lang = 'java'): string {
  const nodes = new NodeTables(sig);
  for (const p of sig.params) nodes.walk(p.type, input[p.field]);
  const out: string[] = [];
  for (const nt of nodeTypes(sig)) {
    const rows = nodes.list.get(nt.name) ?? [];
    out.push(String(rows.length));
    for (const r of rows) {
      for (const f of nt.fields) {
        const x = r[f.key];
        if (f.pointer === 'one') out.push(x === null || x === undefined ? '-1' : String(nodes.index.get(x as object) ?? -1));
        else if (f.pointer === 'many') {
          const cs = Array.isArray(x) ? x : [];
          out.push(String(cs.length));
          for (const c of cs) out.push(String(nodes.index.get(c as object) ?? -1));
        } else if (f.type !== null) enc(f.type, x, lang, nodes, out);
      }
    }
  }
  for (const p of sig.params) enc(p.type, input[p.field], lang, nodes, out);
  const d = sig.design;
  if (d !== undefined) {
    // The script: its length, then per call the op's index and its arguments.
    const calls = input[d.field] as unknown[];
    out.push(String(calls.length));
    for (const c of calls) {
      const name = d.form === 'bare' ? (c as string) : d.form === 'tuple' ? ((c as unknown[])[0] as string) : ((c as Obj)[d.nameKey] as string);
      const k = d.ops.findIndex((o) => o.op === name);
      if (k < 0) throw new Error(`the call "${name}" is not one of this problem's methods`);
      out.push(String(k));
      for (const f of d.ops[k]?.fixed ?? []) {
        const v = d.form === 'tuple' ? (c as unknown[])[Number(f.key)] : (c as Obj)[f.key];
        if (v !== f.value) throw new Error(`the call "${name}" has ${f.key} = ${JSON.stringify(v)}, which the method does not take (it was always ${JSON.stringify(f.value)})`);
      }
      for (const a of d.ops[k]?.args ?? []) enc(a.type, d.form === 'tuple' ? (c as unknown[])[Number(a.key)] : (c as Obj)[a.key], lang, nodes, out);
    }
  }
  return `${out.join('\n')}\n`;
}

/** Reads an input text back into the problem's data, as the Java harness reads it (used by the tests and the stand-in runner). */
export function decodeInput(sig: Signature, text: string): Record<string, unknown> {
  let i = 0;
  const skip = (): void => {
    while (i < text.length && text.charCodeAt(i) <= 32) i++;
  };
  const token = (): string => {
    skip();
    const from = i;
    while (i < text.length && text.charCodeAt(i) > 32) i++;
    return text.slice(from, i);
  };
  const scalar = (s: Scalar): unknown => {
    if (s === 'bool') return Number(token()) !== 0;
    if (s === 'string') {
      const n = Number(token());
      i++;
      const v = text.slice(i, i + n);
      i += n;
      return v;
    }
    return Number(token());
  };
  const tables = new Map<string, Obj[]>();
  const nodeAt = (name: string, k: number): Obj | null => (k < 0 ? null : (tables.get(name)?.[k] ?? null));
  const read = (t: TypeNode): unknown => {
    switch (t.kind) {
      case 'scalar':
        return scalar(t.of);
      case 'opt':
        return Number(token()) === 0 ? null : scalar(t.of);
      case 'list':
      case 'tree': {
        const n = Number(token());
        const of: TypeNode = t.kind === 'list' ? t.of : { kind: 'opt', of: t.of };
        return Array.from({ length: n }, () => read(of));
      }
      case 'record': {
        if (t.tuple) {
          // Every field is in the text (absent ones as a 0 flag); a short tuple drops its absent tail.
          const row = t.fields.map((f) => read(f.type));
          let n = row.length;
          while (n > 0 && t.fields[n - 1]!.omittable && row[n - 1] === null) n--;
          return row.slice(0, n);
        }
        const o: Obj = {};
        for (const f of t.fields) {
          const v = read(f.type);
          if (!(f.omittable && v === null)) o[f.key] = v;
        }
        return o;
      }
      case 'node':
        return nodeAt(t.name, Number(token()));
      case 'json':
        return JSON.parse(scalar('string') as string) as unknown;
    }
  };
  for (const nt of nodeTypes(sig)) {
    const n = Number(token());
    const rows = Array.from({ length: n }, (): Obj => ({}));
    tables.set(nt.name, rows);
    for (const r of rows) {
      for (const f of nt.fields) {
        if (f.pointer === 'one') r[f.key] = Number(token());
        else if (f.pointer === 'many') {
          const c = Number(token());
          r[f.key] = Array.from({ length: c }, () => Number(token()));
        } else if (f.type !== null) {
          const v = read(f.type);
          if (!(f.omittable && v === null)) r[f.key] = v;
        }
      }
    }
    // Indices become pointers once every node exists.
    for (const r of rows) {
      for (const f of nt.fields) {
        if (f.pointer === 'one') r[f.key] = nodeAt(nt.name, r[f.key] as number);
        else if (f.pointer === 'many') r[f.key] = (r[f.key] as number[]).map((k) => nodeAt(nt.name, k));
      }
    }
  }
  const got: Obj = Object.fromEntries(sig.params.map((p) => [p.field, read(p.type)]));
  const d = sig.design;
  if (d !== undefined) {
    const n = Number(token());
    got[d.field] = Array.from({ length: n }, () => {
      const o = d.ops[Number(token())];
      if (o === undefined) throw new Error('bad op index');
      const vals = new Map(o.args.map((a) => [a.key, read(a.type)] as const));
      if (d.form === 'bare') return o.op;
      const valueAt = (k: string): unknown => (k === d.nameKey ? o.op : vals.has(k) ? vals.get(k) : o.fixed.find((f) => f.key === k)?.value);
      const absent = (k: string): boolean => o.args.find((x) => x.key === k)?.omittable === true && vals.get(k) === null;
      if (d.form === 'tuple') {
        const row = o.keys.map(valueAt);
        let m = row.length;
        while (m > 1 && absent(o.keys[m - 1] ?? '')) m--;
        return row.slice(0, m);
      }
      const rec: Obj = {};
      for (const k of o.keys) if (!absent(k)) rec[k] = valueAt(k);
      return rec;
    });
    return got;
  }
  return got;
}

/** Reads the program's stdout: what the learner printed, and the answer JSON (null when the marker never came). */
export function splitOutput(stdout: string): { readonly printed: string; readonly answer: string | null } {
  const text = stdout.replace(/\r\n/g, '\n');
  const at = text.lastIndexOf(RESULT_MARKER);
  // Trailing line breaks (the learner's last one, and the one the harness puts before the marker) are not shown.
  if (at < 0) return { printed: text.replace(/\n+$/, ''), answer: null };
  return { printed: text.slice(0, at).replace(/\n+$/, ''), answer: text.slice(at + RESULT_MARKER.length).trim() };
}

/* ================================================================ C++ */

const CPP_SCALAR: Record<Scalar, string> = { int: 'int', long: 'long long', double: 'double', bool: 'bool', string: 'string' };
const CPP_ZERO: Record<Scalar, string> = { int: '0', long: '0', double: '0.0', bool: 'false', string: '""' };

const treeName = (t: Extract<TypeNode, { kind: 'tree' }>): string => t.node ?? 'TreeNode';

export function cppType(t: TypeNode): string {
  switch (t.kind) {
    case 'scalar':
      return CPP_SCALAR[t.of];
    case 'opt':
      return `optional<${CPP_SCALAR[t.of]}>`;
    case 'list':
      return `vector<${cppType(t.of)}>`;
    case 'record':
      return t.name;
    case 'tree':
      return `${treeName(t)}*`;
    case 'node':
      return `${t.name}*`;
    case 'json':
      return 'Json';
  }
}

const cppParam = (t: TypeNode, name: string): string => (t.kind === 'list' || t.kind === 'record' || t.kind === 'json' || (t.kind === 'scalar' && t.of === 'string') ? `${cppType(t)}& ${name}` : `${cppType(t)} ${name}`);

function cppZero(t: TypeNode): string {
  if (t.kind === 'scalar') return CPP_ZERO[t.of];
  if (t.kind === 'opt') return 'nullopt';
  if (t.kind === 'tree' || t.kind === 'node') return 'nullptr';
  return '{}';
}

/** The problem's own types, as C++ declarations (shown in the starter and put in the prelude). */
export function cppTypes(sig: Signature): string {
  const named = namedTypes(sig);
  const tree = allTypes(sig).find((t) => t.kind === 'tree' && t.node === undefined);
  const lines: string[] = [];
  if (usesJson(sig)) lines.push(CPP_JSON_TYPE);
  for (const n of named) lines.push(`struct ${n.name};`);
  if (tree?.kind === 'tree') lines.push('struct TreeNode;');
  if (tree?.kind === 'tree') {
    const v = CPP_SCALAR[tree.of];
    lines.push(`struct TreeNode {\n    ${v} val = ${CPP_ZERO[tree.of]};\n    TreeNode* left = nullptr;\n    TreeNode* right = nullptr;\n    TreeNode() {}\n    TreeNode(${v} x) : val(x) {}\n    TreeNode(${v} x, TreeNode* l, TreeNode* r) : val(x), left(l), right(r) {}\n};`);
  }
  for (const n of named) {
    if (n.kind === 'record') {
      lines.push(`struct ${n.name} {\n${n.fields.map((f) => `    ${cppType(f.type)} ${f.name} = ${cppZero(f.type)};`).join('\n')}\n};`);
    } else {
      const body = n.fields.map((f) => (f.pointer === 'one' ? `    ${n.name}* ${f.name} = nullptr;` : f.pointer === 'many' ? `    vector<${n.name}*> ${f.name};` : `    ${cppType(f.type ?? { kind: 'scalar', of: 'int' })} ${f.name} = ${cppZero(f.type ?? { kind: 'scalar', of: 'int' })};`));
      const val = n.fields.find((f) => f.key === 'val' && f.type?.kind === 'scalar');
      if (val?.type?.kind === 'scalar') body.push(`    ${n.name}() {}`, `    ${n.name}(${CPP_SCALAR[val.type.of]} x) : ${val.name}(x) {}`);
      lines.push(`struct ${n.name} {\n${body.join('\n')}\n};`);
    }
  }
  return lines.join('\n');
}

export function cppStarter(sig: Signature): string {
  const types = cppTypes(sig);
  const given = types === '' ? '' : `// Odyssey provides these types:\n${types.split('\n').filter((l) => !/^struct \w+;$/.test(l)).map((l) => `// ${l}`).join('\n')}\n\n`;
  const params = sig.params.map((p) => cppParam(p.type, p.name)).join(', ');
  if (sig.design !== undefined) {
    const methods = sig.design.ops.map((o) => {
      const args = o.args.map((a) => cppParam(a.type, a.name)).join(', ');
      return o.returns === null ? `    void ${o.method}(${args}) {\n    }` : `    ${cppType(o.returns)} ${o.method}(${args}) {\n        return ${cppZero(o.returns)};\n    }`;
    });
    return `${given}class Solution {\npublic:\n    Solution(${params}) {\n    }\n\n${methods.join('\n\n')}\n};\n`;
  }
  return `${given}${cppType(sig.returns)} solve(${params}) {\n    // Write your solution here. Return the answer.\n    return ${cppZero(sig.returns)};\n}\n`;
}

const CPP_PRELUDE = `#include <algorithm>
#include <array>
#include <bitset>
#include <climits>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <functional>
#include <iostream>
#include <limits>
#include <list>
#include <map>
#include <numeric>
#include <optional>
#include <queue>
#include <set>
#include <sstream>
#include <stack>
#include <string>
#include <tuple>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;
`;

const CPP_BASE = `namespace odyssey_io {
inline long long rd_ll() { long long x = 0; std::cin >> x; return x; }
inline int rd_i() { return static_cast<int>(rd_ll()); }
inline long long rd_l() { return rd_ll(); }
inline double rd_d() { std::string t; std::cin >> t; return std::strtod(t.c_str(), nullptr); }
inline bool rd_b() { return rd_ll() != 0; }
inline std::string rd_s() { std::size_t n = 0; std::cin >> n; std::cin.get(); std::string s(n, '\\0'); if (n > 0) std::cin.read(&s[0], static_cast<std::streamsize>(n)); return s; }
inline void wr_i(int x) { std::printf("%d", x); }
inline void wr_l(long long x) { std::printf("%lld", x); }
inline void wr_d(double x) { if (std::isnan(x)) std::printf("null"); else if (std::isinf(x)) std::printf(x > 0 ? "1e999" : "-1e999"); else std::printf("%.17g", x); }
inline void wr_b(bool b) { std::printf(b ? "true" : "false"); }
inline void wr_s(const std::string& s) {
  std::putchar('"');
  for (unsigned char c : s) {
    if (c == '"') std::printf("\\\\\\"");
    else if (c == '\\\\') std::printf("\\\\\\\\");
    else if (c < 0x20 || c == 0x7f) std::printf("\\\\u%04x", c);
    else std::putchar(c);
  }
  std::putchar('"');
}
inline void wr_key(const char* k) { std::printf("\\"%s\\":", k); }
`;

function cppScalarFn(s: Scalar): string {
  return s === 'int' ? 'i' : s === 'long' ? 'l' : s === 'double' ? 'd' : s === 'bool' ? 'b' : 's';
}

/** Readers, writers and node tables for every type in the signature. */
function cppIo(sig: Signature): string {
  const types = allTypes(sig);
  const decl: string[] = [];
  const defs: string[] = [];
  for (const nt of nodeTypes(sig)) decl.push(`inline std::vector<${nt.name}*> tab_${nt.name};`);
  if (usesJson(sig)) defs.push(CPP_JSON_IO);
  for (const t of types) {
    const k = typeKey(t);
    const ct = cppType(t);
    switch (t.kind) {
      case 'scalar':
        if (k !== cppScalarFn(t.of)) throw new Error('scalar key');
        break;
      case 'opt': {
        const s = cppScalarFn(t.of);
        decl.push(`inline ${ct} rd_${k}();`, `inline void wr_${k}(const ${ct}& x);`);
        defs.push(`inline ${ct} rd_${k}() { if (rd_ll() == 0) return std::nullopt; return rd_${s}(); }`, `inline void wr_${k}(const ${ct}& x) { if (!x) std::printf("null"); else wr_${s}(*x); }`);
        break;
      }
      case 'list': {
        const e = typeKey(t.of);
        decl.push(`inline ${ct} rd_${k}();`, `inline void wr_${k}(const ${ct}& v);`);
        defs.push(
          `inline ${ct} rd_${k}() { std::size_t n = static_cast<std::size_t>(rd_ll()); ${ct} v; v.reserve(n); for (std::size_t i = 0; i < n; i++) v.push_back(rd_${e}()); return v; }`,
          `inline void wr_${k}(const ${ct}& v) { std::putchar('['); for (std::size_t i = 0; i < v.size(); i++) { if (i > 0) std::putchar(','); wr_${e}(v[i]); } std::putchar(']'); }`,
        );
        break;
      }
      case 'record': {
        decl.push(`inline ${ct} rd_${k}();`, `inline void wr_${k}(const ${ct}& x);`);
        defs.push(`inline ${ct} rd_${k}() { ${ct} x; ${t.fields.map((f) => `x.${f.name} = rd_${typeKey(f.type)}();`).join(' ')} return x; }`);
        defs.push(`inline void wr_${k}(const ${ct}& x) {\n  bool first = true; (void)first;\n  std::putchar('${t.tuple ? '[' : '{'}');\n${t.fields.map((f) => recordWrite(t, f)).join('\n')}\n  std::putchar('${t.tuple ? ']' : '}'}');\n}`);
        break;
      }
      case 'tree': {
        const tn = treeName(t);
        const ok = `o${t.of[0] ?? 'x'}`;
        const vs = cppScalarFn(t.of);
        decl.push(`inline ${tn}* rd_${k}();`, `inline void wr_${k}(${tn}* root);`);
        defs.push(`inline ${tn}* rd_${k}() {
  std::size_t n = static_cast<std::size_t>(rd_ll());
  std::vector<std::optional<${CPP_SCALAR[t.of]}>> a; a.reserve(n);
  for (std::size_t i = 0; i < n; i++) a.push_back(rd_${ok}());
  if (a.empty() || !a[0]) return nullptr;
  ${tn}* root = new ${tn}(); root->val = *a[0];
  std::deque<${tn}*> q; q.push_back(root);
  std::size_t i = 1;
  while (!q.empty() && i < a.size()) {
    ${tn}* p = q.front(); q.pop_front();
    if (i < a.size()) { if (a[i]) { p->left = new ${tn}(); p->left->val = *a[i]; q.push_back(p->left); } i++; }
    if (i < a.size()) { if (a[i]) { p->right = new ${tn}(); p->right->val = *a[i]; q.push_back(p->right); } i++; }
  }
  return root;
}`);
        defs.push(`inline void wr_${k}(${tn}* root) {
  std::vector<${tn}*> q; q.push_back(root);
  for (std::size_t h = 0; h < q.size() && q.size() < 2000000; h++) { if (q[h] != nullptr) { q.push_back(q[h]->left); q.push_back(q[h]->right); } }
  while (!q.empty() && q.back() == nullptr) q.pop_back();
  std::putchar('[');
  for (std::size_t h = 0; h < q.size(); h++) { if (h > 0) std::putchar(','); if (q[h] == nullptr) std::printf("null"); else wr_${vs}(q[h]->val); }
  std::putchar(']');
}`);
        break;
      }
      case 'node': {
        const nt = nodeTypes(sig).find((n) => n.name === t.name);
        if (nt === undefined) throw new Error('node type');
        decl.push(`inline ${ct} rd_${k}();`, `inline void wr_${k}(${ct} p);`, `inline void wr_${k}_at(${ct} p, std::unordered_set<const void*>& path);`);
        defs.push(`inline ${ct} rd_${k}() { long long i = rd_ll(); return i < 0 ? nullptr : tab_${t.name}[static_cast<std::size_t>(i)]; }`);
        defs.push(`inline void wr_${k}_at(${ct} p, std::unordered_set<const void*>& path) {
  if (p == nullptr) { std::printf("null"); return; }
  if (path.count(p) > 0) { std::printf("\\"<cycle>\\""); return; }
  path.insert(p);
  bool first = true; (void)first;
  std::putchar('{');
${nt.fields.map((f) => nodeWrite(nt, f)).join('\n')}
  std::putchar('}');
  path.erase(p);
}
inline void wr_${k}(${ct} p) { std::unordered_set<const void*> path; wr_${k}_at(p, path); }`);
        break;
      }
    }
  }
  const tables = nodeTypes(sig)
    .map((nt) => {
      const fieldReads = nt.fields
        .map((f) => {
          if (f.pointer === 'one') return `{ long long j = rd_ll(); t[i]->${f.name} = j < 0 ? nullptr : t[static_cast<std::size_t>(j)]; }`;
          if (f.pointer === 'many') return `{ std::size_t c = static_cast<std::size_t>(rd_ll()); for (std::size_t m = 0; m < c; m++) { long long j = rd_ll(); t[i]->${f.name}.push_back(j < 0 ? nullptr : t[static_cast<std::size_t>(j)]); } }`;
          return `t[i]->${f.name} = rd_${typeKey(f.type ?? { kind: 'scalar', of: 'int' })}();`;
        })
        .join(' ');
      return `inline void rd_table_${nt.name}() { auto& t = tab_${nt.name}; std::size_t n = static_cast<std::size_t>(rd_ll()); t.clear(); for (std::size_t i = 0; i < n; i++) t.push_back(new ${nt.name}()); for (std::size_t i = 0; i < n; i++) { ${fieldReads} } }`;
    })
    .join('\n');
  return `${decl.join('\n')}\n${defs.join('\n')}\n${tables}\n`;
}

function recordWrite(t: Rec, f: RecordField): string {
  const val = `x.${f.name}`;
  const sep = `if (!first) std::putchar(','); first = false;`;
  const key = t.tuple ? '' : ` wr_key("${f.key}");`;
  const body = `${sep}${key} wr_${typeKey(f.type)}(${val});`;
  return f.omittable ? `  if (${val}) { ${body} }` : `  { ${body} }`;
}

function nodeWrite(t: Nd, f: NodeField): string {
  const sep = `if (!first) std::putchar(','); first = false; wr_key("${f.key}");`;
  const k = `N${t.name}`;
  if (f.pointer === 'one') return `  { ${sep} wr_${k}_at(p->${f.name}, path); }`;
  if (f.pointer === 'many') return `  { ${sep} std::putchar('['); for (std::size_t i = 0; i < p->${f.name}.size(); i++) { if (i > 0) std::putchar(','); wr_${k}_at(p->${f.name}[i], path); } std::putchar(']'); }`;
  const body = `${sep} wr_${typeKey(f.type ?? { kind: 'scalar', of: 'int' })}(p->${f.name});`;
  return f.omittable ? `  if (p->${f.name}) { ${body} }` : `  { ${body} }`;
}

/** Design mode: build Solution, make every call (answers kept by type, so the learner's printing stays apart), then print them in order. */
function cppDesignBody(d: Design, args: string): string {
  const store = d.ops.map((o, k) => (o.returns === null ? '' : `  std::vector<${cppType(o.returns)}> res${String(k)};`)).filter((l) => l !== '');
  const cases = d.ops.map((o, k) => {
    const reads = o.args.map((a, i) => `${cppType(a.type)} x${String(i)} = odyssey_io::rd_${typeKey(a.type)}();`).join(' ');
    const call = `sol.${o.method}(${o.args.map((_, i) => `x${String(i)}`).join(', ')})`;
    return o.returns === null
      ? `      case ${String(k)}: { ${reads} ${call};${d.compact ? '' : ' order.push_back({-1, 0});'} break; }`
      : `      case ${String(k)}: { ${reads} res${String(k)}.push_back(${call}); order.push_back({${String(k)}, res${String(k)}.size() - 1}); break; }`;
  });
  const writes = d.ops.map((o, k) => (o.returns === null ? '' : `      case ${String(k)}: odyssey_io::wr_${typeKey(o.returns)}(res${String(k)}[order[q].second]); break;`)).filter((l) => l !== '');
  return `  Solution sol${args === '' ? '' : `(${args})`};
${store.join('\n')}
  std::vector<std::pair<int, std::size_t>> order;
  int calls = odyssey_io::rd_i();
  for (int q = 0; q < calls; q++) {
    switch (odyssey_io::rd_i()) {
${cases.join('\n')}
      default: break;
    }
  }
  std::fflush(stdout);
  std::printf("\\n${RESULT_MARKER}\\n");
  std::putchar('[');
  for (std::size_t q = 0; q < order.size(); q++) {
    if (q > 0) std::putchar(',');
    switch (order[q].first) {
${writes.join('\n')}
      default: std::printf("null"); break;
    }
  }
  std::printf("]\\n");`;
}

/** The one file handed to the C++ compiler. Compiler messages for the learner's code name solution.cpp. */
export function cppProgram(sig: Signature, learner: string, mode: TraceMode = 'judge'): ReadonlyArray<{ readonly name: string; readonly content: string }> {
  if (mode !== 'judge') learner = rewrite(learner, 'cpp', mode).code;
  const reads = sig.params.map((p, i) => `  ${cppType(p.type)} a${String(i)} = odyssey_io::rd_${typeKey(p.type)}();`).join('\n');
  const tables = nodeTypes(sig).map((nt) => `  odyssey_io::rd_table_${nt.name}();`).join('\n');
  const args = sig.params.map((_, i) => `a${String(i)}`).join(', ');
  const body = sig.design === undefined
    ? `  ${cppType(sig.returns)} r = solve(${args});
  std::fflush(stdout);
  std::printf("\\n${RESULT_MARKER}\\n");
  odyssey_io::wr_${typeKey(sig.returns)}(r);
  std::printf("\\n");`
    : cppDesignBody(sig.design, args);
  const harness = `${CPP_BASE}${cppIo(sig)}}
int main() {
${mode === 'judge' ? '' : `  ody::mode_ = ${mode === 'trace' ? '1' : '2'};`+'\n'}${tables}
${reads}
${body}
${mode === 'judge' ? '' : '  ody::out();'+'\n'}  return 0;
}
`;
  const types = cppTypes(sig);
  const learnerText = learner.endsWith('\n') ? learner : `${learner}\n`;
  const content = `${CPP_PRELUDE}${mode === 'judge' ? '' : CPP_ODY}${types === '' ? '' : `${types}\n`}#line 1 "${CPP_SOLUTION_FILE}"\n${learnerText}#line 1 "odyssey-harness.cpp"\n${harness}`;
  return [{ name: 'main.cpp', content }];
}

/* ================================================================ Java */

const JAVA_SCALAR: Record<Scalar, string> = { int: 'int', long: 'long', double: 'double', bool: 'boolean', string: 'String' };
const JAVA_BOX: Record<Scalar, string> = { int: 'Integer', long: 'Long', double: 'Double', bool: 'Boolean', string: 'String' };
const JAVA_ZERO: Record<Scalar, string> = { int: '0', long: '0L', double: '0.0', bool: 'false', string: '""' };

export function javaType(t: TypeNode): string {
  switch (t.kind) {
    case 'scalar':
      return JAVA_SCALAR[t.of];
    case 'opt':
      return JAVA_BOX[t.of];
    case 'list':
      return `${javaType(t.of)}[]`;
    case 'record':
      return t.name;
    case 'tree':
      return treeName(t);
    case 'node':
      return t.name;
    case 'json':
      return 'Object';
  }
}

/** `new int[n][]` for `int[][]`, `new Op[n]` for `Op[]`. */
function javaNewArray(full: string, n: string): string {
  const at = full.indexOf('[');
  return `new ${full.slice(0, at)}[${n}]${full.slice(at + 2)}`;
}

function javaZero(t: TypeNode): string {
  if (t.kind === 'scalar') return JAVA_ZERO[t.of];
  if (t.kind === 'list') return javaNewArray(javaType(t), '0');
  return 'null';
}

/** The problem's own classes, as Java (Types.java; also shown in the starter). */
export function javaTypes(sig: Signature): string {
  const out: string[] = [];
  const tree = allTypes(sig).find((t) => t.kind === 'tree' && t.node === undefined);
  if (tree?.kind === 'tree') {
    const v = JAVA_SCALAR[tree.of];
    out.push(`class TreeNode {\n    ${v} val;\n    TreeNode left, right;\n    TreeNode() {}\n    TreeNode(${v} val) { this.val = val; }\n    TreeNode(${v} val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }\n}`);
  }
  for (const n of namedTypes(sig)) {
    if (n.kind === 'record') {
      const fs = n.fields.map((f) => `    ${javaType(f.type)} ${f.name};`).join('\n');
      const args = n.fields.map((f) => `${javaType(f.type)} ${f.name}`).join(', ');
      const sets = n.fields.map((f) => `this.${f.name} = ${f.name};`).join(' ');
      out.push(`class ${n.name} {\n${fs}\n    ${n.name}() {}\n    ${n.name}(${args}) { ${sets} }\n}`);
    } else {
      const fs = n.fields.map((f) => (f.pointer === 'one' ? `    ${n.name} ${f.name};` : f.pointer === 'many' ? `    List<${n.name}> ${f.name} = new ArrayList<>();` : `    ${javaType(f.type ?? { kind: 'scalar', of: 'int' })} ${f.name};`));
      const val = n.fields.find((f) => f.key === 'val' && f.type?.kind === 'scalar');
      fs.push(`    ${n.name}() {}`);
      if (val?.type?.kind === 'scalar') fs.push(`    ${n.name}(${JAVA_SCALAR[val.type.of]} val) { this.${val.name} = val; }`);
      out.push(`class ${n.name} {\n${fs.join('\n')}\n}`);
    }
  }
  return out.join('\n\n');
}

export function javaStarter(sig: Signature): string {
  const types = javaTypes(sig);
  const given = types === '' ? '' : `// Odyssey provides these classes:\n${types.split('\n').map((l) => `// ${l}`).join('\n')}\n\n`;
  const params = sig.params.map((p) => `${javaType(p.type)} ${p.name}`).join(', ');
  if (sig.design !== undefined) {
    const methods = sig.design.ops.map((o) => {
      const args = o.args.map((a) => `${javaType(a.type)} ${a.name}`).join(', ');
      return o.returns === null ? `    public void ${o.method}(${args}) {\n    }` : `    public ${javaType(o.returns)} ${o.method}(${args}) {\n        return ${javaZero(o.returns)};\n    }`;
    });
    return `import java.util.*;\n\n${given}class Solution {\n    public Solution(${params}) {\n    }\n\n${methods.join('\n\n')}\n}\n`;
  }
  return `import java.util.*;\n\n${given}class Solution {\n    public ${javaType(sig.returns)} solve(${params}) {\n        // Write your solution here. Return the answer.\n        return ${javaZero(sig.returns)};\n    }\n}\n`;
}

/** Odyssey's input reader for Java (TeaVM has no Scanner). Reads the token text built by `encodeInput`. */
export const JAVA_IN = `final class In {
    private final String s;
    private int i = 0;

    In(String text) { this.s = text == null ? "" : text; }

    /** The input: the first program argument when given (the browser runner passes it there), else all of standard input. */
    static In open(String[] args) {
        if (args != null && args.length > 0) return new In(args[0]);
        StringBuilder b = new StringBuilder();
        try {
            int c;
            while ((c = System.in.read()) != -1) b.append((char) c);
        } catch (java.io.IOException e) {
            // No standard input: read nothing.
        }
        return new In(b.toString());
    }

    private void skip() { while (i < s.length() && s.charAt(i) <= ' ') i++; }

    private String token() {
        skip();
        int from = i;
        while (i < s.length() && s.charAt(i) > ' ') i++;
        return s.substring(from, i);
    }

    long nextLong() { return Long.parseLong(token()); }
    int nextInt() { return (int) nextLong(); }
    double nextDouble() { return Double.parseDouble(token()); }
    boolean nextBool() { return nextLong() != 0; }

    String nextString() {
        int n = nextInt();
        i++; // the one space between the length and the characters
        String out = s.substring(i, i + n);
        i += n;
        return out;
    }
}
`;

const JAVA_BASE = `    static int rd_i(In in) { return in.nextInt(); }
    static long rd_l(In in) { return in.nextLong(); }
    static double rd_d(In in) { return in.nextDouble(); }
    static boolean rd_b(In in) { return in.nextBool(); }
    static String rd_s(In in) { return in.nextString(); }
    static void w_i(StringBuilder b, int x) { b.append(x); }
    static void w_l(StringBuilder b, long x) { b.append(x); }
    static void w_d(StringBuilder b, double x) {
        if (Double.isNaN(x)) b.append("null");
        else if (Double.isInfinite(x)) b.append(x > 0 ? "1e999" : "-1e999");
        else b.append(Double.toString(x));
    }
    static void w_b(StringBuilder b, boolean x) { b.append(x ? "true" : "false"); }
    static void w_s(StringBuilder b, String x) {
        if (x == null) { b.append("null"); return; }
        b.append('"');
        for (int k = 0; k < x.length(); k++) {
            char c = x.charAt(k);
            if (c == '"') b.append("\\\\\\"");
            else if (c == '\\\\') b.append("\\\\\\\\");
            else if (c < 0x20 || c >= 0x7f) { String h = Integer.toHexString(c); b.append("\\\\u"); for (int z = h.length(); z < 4; z++) b.append('0'); b.append(h); }
            else b.append(c);
        }
        b.append('"');
    }
    static void w_key(StringBuilder b, String k) { b.append('"').append(k).append("\\":"); }
`;

function javaIo(sig: Signature): string {
  const out: string[] = [];
  for (const nt of nodeTypes(sig)) out.push(`    static ${nt.name}[] tab_${nt.name} = new ${nt.name}[0];`);
  if (usesJson(sig)) out.push(JAVA_JSON_IO);
  for (const t of allTypes(sig)) {
    const k = typeKey(t);
    const jt = javaType(t);
    switch (t.kind) {
      case 'scalar':
        break;
      case 'opt': {
        const s = cppScalarFn(t.of);
        out.push(`    static ${jt} rd_${k}(In in) { if (in.nextLong() == 0) return null; return rd_${s}(in); }`);
        out.push(`    static void w_${k}(StringBuilder b, ${jt} x) { if (x == null) b.append("null"); else w_${s}(b, x); }`);
        break;
      }
      case 'list': {
        const e = typeKey(t.of);
        out.push(`    static ${jt} rd_${k}(In in) { int n = in.nextInt(); ${jt} v = ${javaNewArray(jt, 'n')}; for (int i = 0; i < n; i++) v[i] = rd_${e}(in); return v; }`);
        out.push(`    static void w_${k}(StringBuilder b, ${jt} v) { if (v == null) { b.append("null"); return; } b.append('['); for (int i = 0; i < v.length; i++) { if (i > 0) b.append(','); w_${e}(b, v[i]); } b.append(']'); }`);
        break;
      }
      case 'record': {
        out.push(`    static ${jt} rd_${k}(In in) { ${jt} x = new ${jt}(); ${t.fields.map((f) => `x.${f.name} = rd_${typeKey(f.type)}(in);`).join(' ')} return x; }`);
        const body = t.fields
          .map((f) => {
            const w = `if (!first) b.append(','); first = false;${t.tuple ? '' : ` w_key(b, "${f.key}");`} w_${typeKey(f.type)}(b, x.${f.name});`;
            return f.omittable ? `        if (x.${f.name} != null) { ${w} }` : `        { ${w} }`;
          })
          .join('\n');
        out.push(`    static void w_${k}(StringBuilder b, ${jt} x) {\n        if (x == null) { b.append("null"); return; }\n        boolean first = true;\n        b.append('${t.tuple ? '[' : '{'}');\n${body}\n        b.append('${t.tuple ? ']' : '}'}');\n    }`);
        break;
      }
      case 'tree': {
        const tn = treeName(t);
        const ok = `o${t.of[0] ?? 'x'}`;
        const vs = cppScalarFn(t.of);
        const box = JAVA_BOX[t.of];
        out.push(`    static ${tn} rd_${k}(In in) {
        int n = in.nextInt();
        ${box}[] a = new ${box}[n];
        for (int i = 0; i < n; i++) a[i] = rd_${ok}(in);
        if (n == 0 || a[0] == null) return null;
        ${tn} root = new ${tn}(); root.val = a[0];
        java.util.ArrayDeque<${tn}> q = new java.util.ArrayDeque<>(); q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < n) {
            ${tn} p = q.poll();
            if (i < n) { if (a[i] != null) { p.left = new ${tn}(); p.left.val = a[i]; q.add(p.left); } i++; }
            if (i < n) { if (a[i] != null) { p.right = new ${tn}(); p.right.val = a[i]; q.add(p.right); } i++; }
        }
        return root;
    }`);
        out.push(`    static void w_${k}(StringBuilder b, ${tn} root) {
        java.util.ArrayList<${tn}> q = new java.util.ArrayList<>(); q.add(root);
        for (int h = 0; h < q.size() && q.size() < 2000000; h++) { if (q.get(h) != null) { q.add(q.get(h).left); q.add(q.get(h).right); } }
        while (!q.isEmpty() && q.get(q.size() - 1) == null) q.remove(q.size() - 1);
        b.append('[');
        for (int h = 0; h < q.size(); h++) { if (h > 0) b.append(','); if (q.get(h) == null) b.append("null"); else w_${vs}(b, q.get(h).val); }
        b.append(']');
    }`);
        break;
      }
      case 'node': {
        const nt = nodeTypes(sig).find((n) => n.name === t.name);
        if (nt === undefined) throw new Error('node type');
        out.push(`    static ${jt} rd_${k}(In in) { int i = in.nextInt(); return i < 0 ? null : tab_${t.name}[i]; }`);
        const body = nt.fields
          .map((f) => {
            const sep = `if (!first) b.append(','); first = false; w_key(b, "${f.key}");`;
            if (f.pointer === 'one') return `        { ${sep} w_${k}_at(b, p.${f.name}, path); }`;
            if (f.pointer === 'many') return `        { ${sep} b.append('['); for (int i = 0; i < p.${f.name}.size(); i++) { if (i > 0) b.append(','); w_${k}_at(b, p.${f.name}.get(i), path); } b.append(']'); }`;
            const w = `${sep} w_${typeKey(f.type ?? { kind: 'scalar', of: 'int' })}(b, p.${f.name});`;
            return f.omittable ? `        if (p.${f.name} != null) { ${w} }` : `        { ${w} }`;
          })
          .join('\n');
        out.push(`    static void w_${k}_at(StringBuilder b, ${jt} p, java.util.IdentityHashMap<Object, Boolean> path) {
        if (p == null) { b.append("null"); return; }
        if (path.containsKey(p)) { b.append("\\"<cycle>\\""); return; }
        path.put(p, Boolean.TRUE);
        boolean first = true;
        b.append('{');
${body}
        b.append('}');
        path.remove(p);
    }
    static void w_${k}(StringBuilder b, ${jt} p) { w_${k}_at(b, p, new java.util.IdentityHashMap<Object, Boolean>()); }`);
        break;
      }
    }
  }
  for (const nt of nodeTypes(sig)) {
    const reads = nt.fields
      .map((f) => {
        if (f.pointer === 'one') return `{ int j = in.nextInt(); t[i].${f.name} = j < 0 ? null : t[j]; }`;
        if (f.pointer === 'many') return `{ int c = in.nextInt(); for (int m = 0; m < c; m++) { int j = in.nextInt(); t[i].${f.name}.add(j < 0 ? null : t[j]); } }`;
        return `t[i].${f.name} = rd_${typeKey(f.type ?? { kind: 'scalar', of: 'int' })}(in);`;
      })
      .join(' ');
    out.push(`    static void rd_table_${nt.name}(In in) { int n = in.nextInt(); ${nt.name}[] t = new ${nt.name}[n]; for (int i = 0; i < n; i++) t[i] = new ${nt.name}(); for (int i = 0; i < n; i++) { ${reads} } tab_${nt.name} = t; }`);
  }
  return out.join('\n');
}

/** Design mode: build Solution, make every call, then print the answers after the marker (the learner's printing comes first). */
function javaDesignBody(d: Design, args: string): string {
  const cases = d.ops.map((o, k) => {
    const reads = o.args.map((a, i) => `${javaType(a.type)} x${String(i)} = rd_${typeKey(a.type)}(in);`).join(' ');
    const call = `sol.${o.method}(${o.args.map((_, i) => `x${String(i)}`).join(', ')})`;
    return o.returns === null
      ? `                case ${String(k)}: { ${reads} ${call};${d.compact ? '' : ` if (any) r.append(','); any = true; r.append("null");`} break; }`
      : `                case ${String(k)}: { ${reads} if (any) r.append(','); any = true; w_${typeKey(o.returns)}(r, ${call}); break; }`;
  });
  return `        Solution sol = new Solution(${args});
        StringBuilder r = new StringBuilder();
        r.append('[');
        boolean any = false;
        int calls = in.nextInt();
        for (int q = 0; q < calls; q++) {
            switch (in.nextInt()) {
${cases.join('\n')}
                default: break;
            }
        }
        r.append(']');
        System.out.println("\\n${RESULT_MARKER}\\n" + r.toString());`;
}


/** The types javaTypes/cppTypes generate, with their field names: what a trace can open up. */
export function shownTypes(sig: Signature): Array<{ name: string; fields: string[]; links: string[] }> {
  const out: Array<{ name: string; fields: string[]; links: string[] }> = [];
  // Only a tree type this signature generated the class for; a tied one is in namedTypes below.
  if (allTypes(sig).some((t) => t.kind === 'tree' && t.node === undefined)) out.push({ name: 'TreeNode', fields: ['val', 'left', 'right'], links: ['left', 'right'] });
  for (const n of namedTypes(sig)) {
    if (n.kind === 'record') out.push({ name: n.name, fields: n.fields.map((f) => f.name), links: [] });
    else out.push({ name: n.name, fields: n.fields.map((f) => f.name), links: n.fields.filter((f) => f.pointer === 'one').map((f) => f.name) });
  }
  return out;
}

/**
 * Round a recorded Java run: the steps recorded so far are printed even when the code throws (the
 * error is then thrown on, so the run still fails with it), and a run ended for going on too long
 * ends quietly with its record.
 */
const JAVA_TRACE_CATCH = `        } catch (Ody.Stop odyStop) {
            System.out.print(Ody.out());
            return;
        } catch (RuntimeException | Error odyThrown) {
            System.out.print(Ody.out());
            throw odyThrown;
        }
`;

/** The files handed to the Java compiler: the learner's Solution.java, Types.java, Main.java and In.java. */
export function javaProgram(sig: Signature, learner: string, mode: TraceMode = 'judge', splitFrames = false): ReadonlyArray<{ readonly name: string; readonly content: string }> {
  if (mode !== 'judge') learner = rewrite(learner, 'java', mode, splitFrames).code;
  const tables = nodeTypes(sig).map((nt) => `        rd_table_${nt.name}(in);`).join('\n');
  const reads = sig.params.map((p, i) => `        ${javaType(p.type)} a${String(i)} = rd_${typeKey(p.type)}(in);`).join('\n');
  const args = sig.params.map((_, i) => `a${String(i)}`).join(', ');
  const main = `import java.util.*;

public class Main {
${JAVA_BASE}
${javaIo(sig)}

    public static void main(String[] args) {
        In in = In.open(args);
${mode === 'judge' ? '' : `        Ody.mode = ${mode === 'trace' ? '1' : '2'};`+'\n'}${tables}
${reads}
${mode === 'trace' ? '        try {\n' : ''}${sig.design === undefined ? `        ${javaType(sig.returns)} r = new Solution().solve(${args});
        StringBuilder b = new StringBuilder();
        b.append("\\n${RESULT_MARKER}\\n");
        w_${typeKey(sig.returns)}(b, r);
        System.out.println(b.toString());` : javaDesignBody(sig.design, args)}
${mode === 'trace' ? JAVA_TRACE_CATCH : ''}${mode === 'judge' ? '' : '        System.out.print(Ody.out());'+'\n'}    }
}
`;
  const types = javaTypes(sig);
  return [
    { name: JAVA_SOLUTION_FILE, content: learner },
    { name: 'Types.java', content: `import java.util.*;\n\n${types}\n` },
    { name: 'Main.java', content: main },
    { name: 'In.java', content: JAVA_IN },
    ...(mode === 'judge' ? [] : [{ name: 'Ody.java', content: javaOdy(shownTypes(sig)) }]),
  ];
}
