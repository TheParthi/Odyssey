import type { Part } from './parts.js';
import type { StructStep } from './structure.js';

/**
 * A row of answers the code fills in one at a time, each worked out from answers already there
 * (`ways[i] = ways[i - 1] + ways[i - 2]`). It is drawn as a row of empty slots: a slot stays empty
 * until the code writes it, and arrows run from the slots the line reads to the one it writes.
 * Which slots those are is worked out from the line and the recorded variables, and checked
 * against what really changed; when that cannot be done, no arrow is drawn.
 */
export interface Fill {
  readonly values: ReadonlyArray<string>;
  readonly written: ReadonlyArray<boolean>;
  /** The slot the line wrote, and the slots of the same row it read. */
  readonly target: number | null;
  readonly reads: ReadonlyArray<number>;
  /** False when the line also read a slot that could not be worked out. */
  readonly whole: boolean;
  readonly marks: Readonly<Record<string, number>>;
}

const MOST = 18;
/** What a slot holds when nothing has been worked out for it. A row that starts with 1s holds real answers. */
const NOTHING = /^(?:0|-1|-?∞|-?Infinity|false|null|undefined|None|False|)$/;
const ASSIGN = /([A-Za-z_]\w*)\s*\[([^[\]]+)\]\s*=(?!=)\s*([^;]+)/g;

/** `i - 1` with the recorded value of `i`; null for anything but names, whole numbers, + and -. */
export function indexOf(expr: string, vars: ReadonlyMap<string, string>): number | null {
  const parts = expr.replace(/\s+/g, '').match(/[+-]?[^+-]+/g);
  if (parts === null) return null;
  let sum = 0;
  for (const p of parts) {
    const t = p.replace(/^[+-]/, '');
    const v = /^\d+$/.test(t) ? t : /^[A-Za-z_]\w*$/.test(t) ? vars.get(t) : undefined;
    if (v === undefined || !/^-?\d+$/.test(v)) return null;
    sum += (p.startsWith('-') ? -1 : 1) * Number(v);
  }
  return sum;
}

/** The slots of `name` that `text` mentions. */
function readsOf(name: string, text: string, vars: ReadonlyMap<string, string>): { at: number[]; whole: boolean } {
  const found = [...text.matchAll(new RegExp(`\\b${name}\\s*\\[`, 'g'))];
  const at: number[] = [];
  let whole = true;
  for (const m of found) {
    const inner = /^[^[\]]+(?=\])/.exec(text.slice(m.index + m[0].length));
    const i = inner === null ? null : indexOf(inner[0], vars);
    if (i === null) whole = false;
    else if (!at.includes(i)) at.push(i);
  }
  return { at, whole };
}

/**
 * Whether an index moves along the row by counting. In a graph or a set of groups the index is a
 * node that was looked up, its neighbours in the row mean nothing, and arrows along it would mislead.
 */
function counted(index: string, source: string): boolean {
  const names = index.match(/[A-Za-z_]\w*/g) ?? [];
  return names.every((n) => new RegExp(`\\b${n}\\s*(?:\\+\\+|--|[+-]=)|(?:\\+\\+|--)${n}\\b|\\bfor\\s+${n}\\s+in\\s+range\\b`).test(source));
}

/** Names of the rows that are made empty by the code and filled from themselves. */
export function tables(source: string): string[] {
  const names = new Set<string>();
  for (const m of source.matchAll(ASSIGN)) if (counted(m[2]!, source) && new RegExp(`\\b${m[1]!}\\s*\\[`).test(m[3]!)) names.add(m[1]!);
  return [...names].filter(
    (n) =>
      new RegExp(`\\b${n}\\s*(?::[^=\\n]+)?=\\s*(?:new\\s+\\w+\\s*(?:\\[[^\\]]*\\](?!\\s*\\[)|\\()|\\[[^\\[\\],]*\\]\\s*\\*|Array)|vector<\\s*[\\w ]+>\\s*${n}\\s*\\(`).test(source) &&
      !new RegExp(`\\b${n}\\s*\\[[^\\]]*\\]\\s*\\[`).test(source) &&
      // Counted up in place, the same slot is written again and again: that is a tally, not a table.
      !new RegExp(`\\b${n}\\s*\\[[^\\]]*\\]\\s*(?:\\+\\+|--|[+*/-]=)`).test(source),
  );
}

export function fillTables(source: string, steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  const lines = source.split('\n');
  // Beside a graph or a tree, a row holds something about each node; it is not filled along its length.
  if (shown.flat().some((p) => p.kind === 'ntree' || (p.kind === 'viz' && p.viz.kind !== 'list'))) return;
  for (const name of tables(source)) {
    const rows = shown.flat().flatMap((p) => (p.name === name ? [p] : []));
    const size = rows[0]?.kind === 'panel' && rows[0].panel.type === 'row' ? rows[0].panel.values.length : 0;
    if (size < 3 || size > MOST || rows.some((p) => p.kind !== 'panel' || p.panel.type !== 'row' || p.panel.values.length !== size || p.panel.more > 0 || p.panel.use !== undefined || p.panel.chars)) continue;
    const made: Array<{ parts: Part[]; at: number; part: Part }> = [];
    let written = Array.from({ length: size }, () => false);
    let before: ReadonlyArray<string> | null = null;
    let flows = 0;
    shown.forEach((parts, k) => {
      const at = parts.findIndex((p) => p.name === name);
      const p = parts[at];
      if (p?.kind !== 'panel' || p.panel.type !== 'row') return;
      const now = p.panel.values;
      const old = before;
      if (old === null) written = now.map((v) => !NOTHING.test(v));
      const diff = old === null ? [] : now.flatMap((v, i) => (v === old[i] ? [] : [i]));
      let target: number | null = null;
      let reads: number[] = [];
      let whole = true;
      const text = lines[(steps[k]?.line ?? 0) - 1] ?? '';
      const vars = new Map(steps[k]?.vars ?? []);
      const wrote = [...text.matchAll(ASSIGN)].filter((m) => m[1] === name);
      const one = wrote.length === 1 ? wrote[0]! : undefined;
      if (one !== undefined && !p.dim) {
        const i = indexOf(one[2]!, vars);
        // Written for certain when the slot changed, or when nothing on the line could have skipped it.
        const sure = i !== null && i >= 0 && i < size && diff.every((d) => d === i) && (diff.length === 1 || !/\b(?:if|for|while)\b|\?/.test(text));
        if (sure) {
          target = i;
          const r = readsOf(name, one[3]!, vars);
          reads = r.at.filter((x) => x !== i && x >= 0 && x < size);
          whole = r.whole;
          if (reads.length > 0) flows++;
        }
      }
      if (target !== null || diff.length === 1) {
        written = [...written];
        // A slot that is read before it is written counts for what it started as, so it is shown.
        for (const r of reads) written[r] = true;
        written[target ?? diff[0]!] = true;
      } else if (old !== null && diff.length > 1 && diff.length < size - 1) {
        written = written.map((w, i) => w || diff.includes(i));
      }
      before = now;
      // A pointer that has already moved on to the next slot would seem to belong to the slot being filled.
      const after = new Map(steps[k + 1]?.vars ?? steps[k]?.vars ?? []);
      const marks = Object.fromEntries(Object.entries(p.panel.marks).filter(([n]) => /^\w+$/.test(n) && (target === null || vars.get(n) === after.get(n))));
      made.push({ parts, at, part: { name, dim: p.dim, kind: 'fill', fill: { values: now, written, target, reads, whole, marks } } });
    });
    if (flows > 0) for (const m of made) m.parts[m.at] = m.part;
  }
}
