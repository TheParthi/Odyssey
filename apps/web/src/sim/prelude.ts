import type { DataPanel, Viz } from '@odyssey/engine-dsa/algo';
import type { StructStep } from './structure.js';

/**
 * A tree or a linked list arrives as plain text, so a listing first builds it, node by node. That
 * is housekeeping, not the solution: an explained run starts with the structure already standing.
 */

const indentOf = (l: string) => l.length - l.trimStart().length;
const BUILDS_LIST = /\bnext: (?:head|top|l1|l2|\w+Head|[ab])\b|= new (?:List)?Node\([^)]*\b(?:head|l1|l2|[ab])\)|\bnodes\[i\]\.next = nodes\[i \+ 1\]/;

/** The last line of the part that only builds the input, or 0 when there is none. */
export function preludeEnd(source: string): number {
  const lines = source.split('\n');
  const root = lines.findIndex((l) => /^\s*const root = .*\bnodes\b/.test(l));
  if (root > 0 && /\.map\(\(v\) => \(v === null \? null/.test(lines.slice(0, root).join('\n'))) {
    // A builder written as a helper function is called later: its lines are not a prelude.
    const before = lines.slice(1, root).some((l) => /^\s*function\b/.test(l));
    return before ? 0 : root + 1;
  }
  let end = 0;
  for (let i = 1; i < lines.length; i++) {
    const open = /^(\s*)for \(/.exec(lines[i] ?? '');
    if (open === null) continue;
    const close = lines.findIndex((l, k) => k > i && indentOf(l) === open[1]!.length && /^\s*\}/.test(l));
    if (close < 0 || indentOf(lines[i]!) !== 2) break;
    if (!BUILDS_LIST.test(lines.slice(i + 1, close).join('\n'))) break;
    end = close + 1;
    i = close;
  }
  return end;
}

/** The run without its building steps, and without the names only those steps used. */
export function afterBuilding(source: string, steps: ReadonlyArray<StructStep>): ReadonlyArray<StructStep> {
  const end = preludeEnd(source);
  if (end === 0) return steps;
  const from = steps.findIndex((s) => s.line > end);
  // Everything the code did was the building: then that is the story.
  if (from < 1 || steps.length - from < 3) return steps;
  const rest = source.split('\n').slice(end).join('\n');
  const used = (name: string) => new RegExp(`\\b${name.replace(/[^\w]/g, '\\$&')}\\b`).test(rest);
  const pick = <T,>(marks: Readonly<Record<string, T>>): Record<string, T> => Object.fromEntries(Object.entries(marks).filter(([n]) => used(n)));
  const clean = (v: Viz | null): Viz | null => {
    if (v === null) return null;
    if (v.kind === 'data') return { ...v, panels: v.panels.flatMap((p): DataPanel[] => (p.type === 'picture' ? [{ ...p, viz: clean(p.viz)! }] : used(p.name) ? [p] : [])) };
    if (v.kind === 'list') return { ...v, marks: pick(v.marks) };
    if (v.kind === 'tree' && v.learner !== undefined) return { ...v, learner: { ...v.learner, marks: pick(v.learner.marks), groups: v.learner.groups.filter(([n]) => used(n)) } };
    return v;
  };
  return steps.slice(from).map((s) => ({ ...s, vars: s.vars.filter(([n]) => used(n)), viz: clean(s.viz) }));
}

const MOVES = /^(?:dirs?|directions|moves|deltas|d[xyrc])$/i;
const small = (v: string) => /^-?[012]$/.test(v);
/** Only the code needs a list of moves such as [0, 1], [1, 0]: the picture shows where each one lands. */
const onlyMoves = (p: DataPanel): boolean =>
  (p.type === 'grid' && MOVES.test(p.name) && p.rows.every((r) => r.every(small))) ||
  (p.type === 'row' && MOVES.test(p.name) && p.values.every((v) => small(v) || /^\[-?[012], ?-?[012]\]$/.test(v)));
const YES_NO = /^(?:true|false|undefined)$/;
/** A box nobody has filled is drawn empty, and a tick list says "yes" where it is ticked. */
const boxes = (cells: ReadonlyArray<string>, ticks: boolean) => cells.map((c) => (c === 'undefined' || (ticks && c === 'false') ? '' : ticks && c === 'true' ? 'yes' : c));

/** The same steps with what only a programmer reads taken off the stage. */
export function forReader(steps: ReadonlyArray<StructStep>): ReadonlyArray<StructStep> {
  const clean = (v: Viz | null): Viz | null => {
    if (v === null || v.kind !== 'data') return v;
    const kept = v.panels.filter((p) => !onlyMoves(p));
    return {
      ...v,
      panels: (kept.length === 0 ? v.panels : kept).map((p): DataPanel => {
        if (p.type === 'picture') return { ...p, viz: clean(p.viz)! };
        if (p.type === 'grid') return { ...p, rows: p.rows.map((r) => boxes(r, p.rows.every((x) => x.every((c) => YES_NO.test(c))))) };
        if (p.type === 'row' && !p.chars) return { ...p, values: boxes(p.values, p.values.every((c) => YES_NO.test(c))) };
        return p;
      }),
    };
  };
  return steps.map((s) => ({ ...s, viz: clean(s.viz) }));
}
