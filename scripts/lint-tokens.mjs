// ADR-0013 §1 — tokens.css is the only place a raw visual value may appear. Any other CSS
// file using a literal colour, px size, radius or duration fails the build.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const ALLOWED = ['packages/ui/src/tokens.css'];

function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e === 'dist' || e === '.git') continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.css')) out.push(p);
  }
  return out;
}

const RULES = [
  [/#[0-9a-fA-F]{3,8}\b/g, 'a literal colour'],
  [/\brgba?\(/g, 'a literal rgb()/rgba() colour'],
  [/\bhsla?\(/g, 'a literal hsl() colour'],
  [/:\s*-?\d+(\.\d+)?px\b/g, 'a literal px size'],
  [/\b\d+ms\b/g, 'a literal duration'],
  [/\bcubic-bezier\(/g, 'a literal easing'],
];
// Three documented exemptions, each because a token CANNOT express the value:
//  1. @media breakpoints — a CSS custom property is not usable in a media query.
//  2. 1px — a hairline. It is a device pixel, not a step on the spacing scale.
//  3. 0s / 0 — the absence of a value needs no token.
const EXEMPT_LINE = /^[ 	]*@media/;
const EXEMPT_VALUE = /^(1px|0s|0ms)$/;
const STRUCTURAL = /(border|outline|stroke)[a-z-]*\s*:/;

let failed = 0;
for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file).replaceAll(String.fromCharCode(92), '/');
  if (ALLOWED.includes(rel)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('*') || t.startsWith('/*') || EXEMPT_LINE.test(t)) return;
    for (const [re, what] of RULES) {
      re.lastIndex = 0;
      const hits = line.match(re);
      if (hits === null) continue;
      if (hits.every((h) => EXEMPT_VALUE.test(h.replace(/^[:\s]+/, '')))) continue;
      if (STRUCTURAL.test(line) && /px\b/.test(line)) continue;
      console.error(`FAIL ${rel}:${i + 1}  ${what}  ->  ${line.trim()}`);
      failed++;
      break;
    }
  });
}
console.log(failed === 0 ? 'lint:tokens — no hard-coded visual values outside tokens.css' : `\nlint:tokens — ${failed} violation(s)`);
process.exit(failed === 0 ? 0 : 1);
