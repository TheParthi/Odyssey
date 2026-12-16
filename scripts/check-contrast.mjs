// ADR-0013 §4 — contrast is a build gate, not a hope. Reads tokens.css, reconstructs both
// themes and all six studio accents, and asserts every pair the design relies on.
// Exits non-zero on any failure. Thresholds are WCAG: 4.5:1 text, 3:1 large text and the
// boundary of an interactive component (1.4.11). Decorative dividers are gated at 1.5:1.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../packages/ui/src/tokens.css', import.meta.url), 'utf8');

/** Every `--name: #hex;` inside the block that starts at the first occurrence of `selector`. */
function block(selector) {
  const i = css.indexOf(selector);
  if (i < 0) throw new Error(`tokens.css: missing ${selector}`);
  const open = css.indexOf('{', i);
  const close = css.indexOf('}', open);
  const out = {};
  for (const line of css.slice(open + 1, close).split('\n')) {
    const m = line.match(/^\s*(--[a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})\s*;/i);
    if (m) out[m[1]] = m[2].toLowerCase();
  }
  return out;
}

const STUDIOS = ['sql', 'dsa', 'programming', 'system-design', 'lld', 'engineering'];
const lightBase = block(':root');
const darkBase = { ...lightBase, ...block("[data-theme='dark']") };

const themes = [];
for (const s of STUDIOS) {
  themes.push({ name: `light/${s}`, vars: { ...lightBase, ...block(`[data-studio='${s}']`) } });
  themes.push({
    name: `dark/${s}`,
    vars: { ...darkBase, ...block(`[data-theme='dark'] [data-studio='${s}']`) },
  });
}

const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const SURFACES = ['--c-bg', '--c-surface', '--c-surface-raised'];
const PAIRS = [];
const add = (fg, bg, need, what) => PAIRS.push([fg, bg, need, what]);

for (const bg of SURFACES) {
  const where = bg.replace('--c-', '');
  add('--c-text', bg, 4.5, `body text on ${where}`);
  add('--c-text-secondary', bg, 4.5, `secondary text on ${where}`);
  add('--c-text-muted', bg, 4.5, `muted text on ${where}`);
  add('--c-flame-text', bg, 4.5, `streak number on ${where}`);
  add('--c-primary', bg, 4.5, `primary as text on ${where}`);
  add('--c-accent-text', bg, 4.5, `studio accent as text on ${where}`);
  add('--c-accent', bg, 3.0, `studio accent as graphic on ${where}`);
  add('--c-focus', bg, 3.0, `focus ring on ${where}`);
  add('--c-border-control', bg, 3.0, `control boundary on ${where}`);
  for (const c of ['keyword', 'string', 'number', 'comment', 'function', 'type']) add(`--c-code-${c}`, bg, 4.5, `code ${c} on ${where}`);
  for (const p of ['--c-real', '--c-derived', '--c-modelled', '--c-curated']) {
    add(p, bg, 4.5, `${p.replace('--c-', '')} label on ${where}`);
  }
  add('--c-lacuna', bg, 3.0, `refusal hatch on ${where}`);
  add('--c-success', bg, 4.5, `success text on ${where}`);
  add('--c-warning', bg, 4.5, `warning text on ${where}`);
  add('--c-danger', bg, 4.5, `danger text on ${where}`);
}
add('--c-border', '--c-bg', 1.5, 'divider on page');
add('--c-border', '--c-surface', 1.5, 'divider on panel');
add('--c-on-primary', '--c-primary', 4.5, 'label inside a primary button');
add('--c-on-accent', '--c-accent-solid', 4.5, 'label inside a studio-accent button');
add('--c-primary', '--c-primary-subtle', 4.5, 'primary text on its own tint');
add('--c-accent-text', '--c-accent-subtle', 4.5, 'accent text on its own tint');
add('--c-danger', '--c-danger-surface', 4.5, 'error text on the error surface');

// Categorised lists (docs/design/categorised-lists-art-direction.md §1.3).
for (const d of ['--c-diff-1', '--c-diff-2', '--c-diff-3']) {
  add(d, '--c-surface-raised', 3.0, `${d.replace('--c-', '')} bar fill on its track`);
  add(d, '--c-surface', 3.0, `${d.replace('--c-', '')} tier glyph on a panel`);
  add(d, '--c-bg', 3.0, `${d.replace('--c-', '')} tier glyph on the page`);
}
add('--c-text', '--c-row-selected', 4.5, 'row title on the keyboard-selected row');
add('--c-text-secondary', '--c-row-selected', 4.5, 'row meta on the keyboard-selected row');
add('--c-focus', '--c-row-selected', 3.0, 'focus ring on the keyboard-selected row');
add('--c-text', '--c-surface-hover', 4.5, 'row title on a hovered row');
// The rule that keeps muted text off hover in dark: hovered meta switches to text-secondary.
add('--c-text-secondary', '--c-surface-hover', 4.5, 'row meta on a hovered row');
add('--c-text', '--c-accent-subtle', 4.5, 'active sidebar item label on its tint');
add('--c-accent-solid', '--c-surface', 3.0, 'ticked checkbox fill on a panel');
add('--c-accent-solid', '--c-surface-hover', 3.0, 'ticked checkbox fill on a hovered row');
// --c-border-control measures 2.65:1 on dark --c-surface-hover, so a hovered row draws its
// checkbox outline in --c-text-secondary instead (lists.css). Gate that pair, not the failing one.
add('--c-text-secondary', '--c-surface-hover', 3.0, 'checkbox outline on a hovered row');
add('--c-accent', '--c-surface-raised', 3.0, 'progress bar fill on its track');

let failed = 0;
let checked = 0;
const seen = new Set();
for (const { name, vars } of themes) {
  for (const [fg, bg, need, what] of PAIRS) {
    const a = vars[fg];
    const b = vars[bg];
    if (a === undefined || b === undefined) {
      console.error(`FAIL ${name}: ${fg} or ${bg} is not a hex token`);
      failed++;
      continue;
    }
    // Studio-independent pairs are identical across the six studios; report each once.
    const key = `${a}|${b}|${need}`;
    if (seen.has(key)) continue;
    seen.add(key);
    checked++;
    const r = ratio(a, b);
    if (r >= need) continue;
    failed++;
    console.error(
      `FAIL ${name.padEnd(22)} ${r.toFixed(2).padStart(5)} : 1  (need ${need})  ${what}  [${a} on ${b}]`,
    );
  }
}
console.log(
  failed === 0
    ? `contrast — ${checked} distinct pairs pass across 2 themes x ${STUDIOS.length} studios`
    : `\ncontrast — ${failed} pair(s) FAILED of ${checked}`,
);
process.exit(failed === 0 ? 0 : 1);
