// Packs the verified reference solutions (packages/engine-dsa/refs) into a few JSON files the
// simulation workspace reads on demand: apps/web/public/sim-refs/<bucket>.json. Run before a
// build or a dev server; the output is generated, not committed.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { parse } from 'acorn';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const refs = join(root, 'packages/engine-dsa/refs');
const out = join(root, 'apps/web/public/sim-refs');
const BUCKETS = 64;
// The same function as apps/web/src/sim/refSources.ts.
const bucketOf = (id) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % BUCKETS;

const buckets = Array.from({ length: BUCKETS }, () => ({}));
let files = 0;
for (const lang of ['java', 'cpp', 'python']) {
  for (const key of ['brute', 'better', 'optimal']) {
    let names = [];
    try {
      names = readdirSync(join(refs, lang, key));
    } catch {
      continue;
    }
    for (const name of names) {
      const id = name.replace(/\.[a-z]+$/, '');
      const b = buckets[bucketOf(id)];
      ((b[id] ??= {})[lang] ??= {})[key] = readFileSync(join(refs, lang, key, name), 'utf8').replace(/\r\n/g, '\n');
      files++;
    }
  }
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
buckets.forEach((b, i) => writeFileSync(join(out, `${String(i)}.json`), JSON.stringify(b)));
console.log(`sim-refs: ${String(files)} reference files in ${String(BUCKETS)} bundles`);

// ---- System Design: each problem's own `solve`, as the JavaScript it compiles to.
// Types are dropped, only what `solve` uses is kept, and `rec.step(note, state)` becomes
// `say(note)`: the line is still there to be lit, and the page shows the recorded note beside it.
function plainSolve(file, text) {
  // Types become blanks; the blanks inside a line are then closed up.
  const bare = stripTypeScriptTypes(text)
    .split('\n')
    .map((l) => {
      const lead = /^\s*/.exec(l)[0];
      return lead + l.slice(lead.length).replace(/ {2,}/g, ' ').replace(/ +([,);])/g, '$1').trimEnd();
    })
    .join('\n');
  const body = parse(bare, { ecmaVersion: 'latest', sourceType: 'module' }).body;
  const named = new Map();
  for (const st of body) {
    const d = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
    if (d === null || d === undefined) continue;
    if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) named.set(d.id.name, { st, d });
    else if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier') named.set(v.id.name, { st, d });
  }
  if (!named.has('solve')) throw new Error(`${file}: no solve`);
  const each = (n, f) => {
    if (n === null || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((x) => each(x, f));
    if (typeof n.type === 'string' && f(n) === false) return;
    // A name after a dot or before a colon is not a reference to a declaration.
    const named = (n.type === 'MemberExpression' && !n.computed) ? 'property' : (n.type === 'Property' && !n.computed && !n.shorthand) ? 'key' : null;
    for (const [k, v] of Object.entries(n)) if (k !== 'type' && k !== 'start' && k !== 'end' && k !== named) each(v, f);
  };
  const keep = new Set();
  const visit = (name) => {
    const x = named.get(name);
    if (x === undefined || keep.has(x.d)) return;
    keep.add(x.d);
    each(x.d, (n) => {
      if (n.type === 'Identifier') visit(n.name);
    });
  };
  visit('solve');
  const parts = [];
  const seen = new Set();
  for (const st of body) {
    const d = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
    if (!keep.has(d) || seen.has(d)) continue;
    seen.add(d);
    const cuts = [];
    each(d, (n) => {
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'rec' && n.callee.property.name === 'step') {
        cuts.push({ start: n.start, end: n.end, note: bare.slice(n.arguments[0].start, n.arguments[0].end) });
        return false;
      }
      return undefined;
    });
    let out = '';
    let a = d.start;
    for (const c of cuts) {
      out += `${bare.slice(a, c.start)}say(${c.note})`;
      a = c.end;
    }
    parts.push(out + bare.slice(a, d.end));
  }
  const all = parts.join('\n\n').replace(/\n\s*\n\s*\n/g, '\n\n');
  // The recorder is gone: so is the parameter, unless a helper is still handed it.
  const without = all.replace(/(function solve\(\w+), rec\)/, '$1)');
  return /\brec\b/.test(without) ? all : without;
}
const sdDir = join(root, 'packages/engine-sysdesign/src/bank');
const sd = {};
for (const b of readdirSync(sdDir).filter((n) => /^batch-\d+$/.test(n))) {
  for (const f of readdirSync(join(sdDir, b)).filter((n) => /^p\d+.*\.ts$/.test(n))) {
    const text = readFileSync(join(sdDir, b, f), 'utf8').replace(/\r\n/g, '\n');
    sd[/\bid: '(sd-\d+)'/.exec(text)[1]] = plainSolve(f, text);
  }
}
writeFileSync(join(out, 'sd.json'), JSON.stringify(sd));

// ---- Low-Level Design: the verified JavaScript reference designs.
const lldDir = join(root, 'packages/engine-lld/src/bank/js');
const lld = {};
for (const f of readdirSync(lldDir).filter((n) => /^l\d+-.*(?<!\.bad)\.js$/.test(n))) lld[`lld-${/^l(\d+)/.exec(f)[1]}`] = readFileSync(join(lldDir, f), 'utf8').replace(/\r\n/g, '\n');
writeFileSync(join(out, 'lld.json'), JSON.stringify(lld));
console.log(`sim-refs: ${String(Object.keys(sd).length)} system design and ${String(Object.keys(lld).length)} low-level design references`);

// ---- Low-Level Design: every language's verified reference files, one bundle for each problem, for
// the Solution tab's full code and its terminal (apps/web/src/studios/lld/bank/solutionFiles.ts).
const lldBank = join(root, 'packages/engine-lld/src/bank');
const whole = {};
for (const lang of ['java', 'cpp', 'python']) {
  for (const d of readdirSync(join(lldBank, lang)).filter((n) => /^l\d+-/.test(n))) {
    const dir = join(lldBank, lang, d, 'ref');
    (whole[`lld-${/^l(\d+)/.exec(d)[1]}`] ??= {})[lang] = readdirSync(dir).map((name) => ({ name, content: readFileSync(join(dir, name), 'utf8').replace(/\r\n/g, '\n') }));
  }
}
for (const [id, code] of Object.entries(lld)) (whole[id] ??= {}).javascript = [{ name: 'simulation.js', content: code }];
for (const [id, files] of Object.entries(whole)) writeFileSync(join(out, `${id}.json`), JSON.stringify(files));
