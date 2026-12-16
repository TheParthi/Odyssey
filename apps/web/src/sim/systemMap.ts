import type { LearnerStep, Shown } from '@odyssey/learner-js';

/**
 * A recorded run, read as a walk over a block diagram.
 *
 * Some System Design problems are given a system drawn as nested blocks: single components,
 * chains (series) and redundant sets (parallel). A solution that works over that drawing calls a
 * function once for each block, and the recorder keeps, for every step, the calls that were live
 * and the arguments they were entered with. This module matches each of those calls to the block
 * it was given, so a picture of the system can light the block the code is on and show what the
 * call for it gave back.
 *
 * Nothing here runs code, and nothing is worked out on the code's behalf. A number is shown on a
 * block only when the run itself shows it:
 *   1. the call's last line is `return x` or `return a.b` and the recorder holds that variable, or
 *      the recorder kept what the call gave back (`gave`, by the call's last step);
 *   2. the outermost call on the whole system returned the run's own answer;
 *   3. the calling function holds a list with one number for each part, and every number already
 *      known by rule 1 sits in its place in that list.
 * When the calls do not walk the drawing — the code loops with its own stack, visits a block
 * twice, or is given something that is not a block diagram — `mapSystem` returns null and the
 * caller keeps the picture it already had.
 */

export type Block =
  | { readonly kind: 'component'; readonly name: string; readonly availability: number }
  | { readonly kind: 'series' | 'parallel'; readonly name: string; readonly parts: ReadonlyArray<Block> };

export interface SysNode {
  /** Its path from the root: "r", "r.1", "r.1.0". */
  readonly id: string;
  readonly block: Block;
  readonly parent: SysNode | null;
  readonly children: ReadonlyArray<SysNode>;
}

export interface SysStep {
  /** The block the innermost call is on. */
  readonly active: string | null;
  /** Groups whose call is still open around it, outermost first. */
  readonly waiting: ReadonlyArray<string>;
  /** Blocks whose call began on this step. */
  readonly entered: ReadonlyArray<string>;
  /** Blocks whose call came back just before this step, innermost first. */
  readonly returned: ReadonlyArray<string>;
  /** Every block whose call has come back by this step, with the number the run shows for it (null: not shown by the run). */
  readonly values: ReadonlyMap<string, string | null>;
  /** The block the code was on when it stopped with an error. */
  readonly failed: string | null;
}

export interface SystemMap {
  readonly root: SysNode;
  readonly nodes: ReadonlyArray<SysNode>;
  readonly steps: ReadonlyArray<SysStep>;
}

/** More blocks than this cannot be read on a stage; the call-stack picture is kept instead. */
export const MAX_BLOCKS = 40;

/** The input as a block diagram, or null when it is not one. */
export function asBlock(v: unknown, depth = 0): Block | null {
  if (typeof v !== 'object' || v === null || depth > 12) return null;
  const o = v as Record<string, unknown>;
  if (typeof o['name'] !== 'string') return null;
  if (o['kind'] === 'component') return typeof o['availability'] === 'number' ? { kind: 'component', name: o['name'], availability: o['availability'] } : null;
  if (o['kind'] !== 'series' && o['kind'] !== 'parallel') return null;
  if (!Array.isArray(o['parts'])) return null;
  const parts: Block[] = [];
  for (const p of o['parts'] as unknown[]) {
    const b = asBlock(p, depth + 1);
    if (b === null) return null;
    parts.push(b);
  }
  return { kind: o['kind'], name: o['name'], parts };
}

function tree(block: Block, parent: SysNode | null, id: string, all: SysNode[]): SysNode {
  const children: SysNode[] = [];
  const node: SysNode = { id, block, parent, children };
  all.push(node);
  if (block.kind !== 'component') block.parts.forEach((p, i) => children.push(tree(p, node, `${id}.${String(i)}`, all)));
  return node;
}

interface Call {
  readonly sig: string;
  readonly node: SysNode | null;
  /** The same block as the call around it: a callback that only hands its argument on. */
  readonly alias: boolean;
  /** The parts of `node` already handed out to calls made from this one. */
  readonly used: Set<SysNode>;
  /** The last step on which this call was the innermost one. */
  top: number;
  readonly from: number;
}

/** A line that is a return and nothing else: once it has run, nothing more of that call can. */
const RETURN = /^\s*return\b/;
/** `return x` or `return a.b` closing a line, also after an `if (...)` on the same line. */
const RETURN_PATH = /\breturn\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*;?\s*\}?\s*$/;
const ARROW_PATH = /=>\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*[;,)]*\s*$/;

/**
 * What tells one block from another in a call's recorded arguments. The recorder keeps an argument
 * only one level deep (a group's parts are counted, not shown), so this is all there is to go on:
 * the kind, the name, and the availability or the number of parts. Two blocks alike in all of
 * these are told apart by the order they are handed out in.
 */
const text = (s: Shown | undefined): string | null => {
  if (s === undefined || s.kind !== 'primitive') return null;
  try {
    const v: unknown = JSON.parse(s.text);
    return typeof v === 'string' ? v : s.text;
  } catch {
    return s.text;
  }
};
function shownMark(s: Shown): string | null {
  if (s.kind !== 'object') return null;
  const get = (k: string) => s.entries.find(([key]) => key === k)?.[1];
  const [kind, name] = [text(get('kind')), text(get('name'))];
  if (kind === null || name === null) return null;
  if (kind === 'component') {
    const a = get('availability');
    return a === undefined || a.kind !== 'primitive' ? null : JSON.stringify([kind, name, Number(a.text)]);
  }
  const parts = get('parts');
  return (kind === 'series' || kind === 'parallel') && parts !== undefined && parts.kind === 'array' ? JSON.stringify([kind, name, parts.items.length + parts.more]) : null;
}
const blockMark = (b: Block): string => JSON.stringify([b.kind, b.name, b.kind === 'component' ? b.availability : b.parts.length]);
const numberText = (s: Shown | undefined): string | null => (s !== undefined && s.kind === 'primitive' && s.text.trim() !== '' && Number.isFinite(Number(s.text)) ? s.text : null);

/** The value of `a.b.c` among a step's recorded variables. */
function read(path: string, vars: LearnerStep['vars']): Shown | undefined {
  const [head, ...rest] = path.split('.');
  let at: Shown | undefined = vars.find(([k]) => k === head)?.[1];
  for (const key of rest) {
    if (at === undefined || at.kind !== 'object') return undefined;
    at = at.entries.find(([k]) => k === key)?.[1];
  }
  return at;
}

/**
 * Matches the run's calls to the blocks of `input`. `finished` says the run reached its end and
 * `answer` is what it returned; `stopped` says it ended in an error.
 */
export function mapSystem(input: unknown, source: string, steps: ReadonlyArray<LearnerStep>, end: { readonly finished: boolean; readonly answer?: unknown; readonly stopped?: boolean; readonly gave?: ReadonlyMap<number, string> }): SystemMap | null {
  const block = asBlock(input);
  if (block === null || steps.length === 0) return null;
  const nodes: SysNode[] = [];
  const root = tree(block, null, 'r', nodes);
  if (nodes.length > MAX_BLOCKS) return null;
  const sigOf = new Map(nodes.map((n) => [n, blockMark(n.block)]));
  const lines = source.split('\n');
  const lineAt = (i: number) => lines[(steps[i]?.line ?? 0) - 1] ?? '';

  const live: Call[] = [];
  const primary = new Map<SysNode, { from: number; to: number | null }>();
  /** Every call on a block, innermost last, for reading what it gave back. */
  const callsOn = new Map<SysNode, Call[]>();
  const perStep: Array<{ active: SysNode | null; waiting: SysNode[]; entered: SysNode[]; returned: SysNode[] }> = [];
  let strange = false;

  const close = (c: Call, at: number, returned: SysNode[]): void => {
    if (c.node === null || c.alias) return;
    const p = primary.get(c.node);
    if (p !== undefined && p.to === null) {
      p.to = at;
      returned.push(c.node);
    }
  };
  const open = (args: LearnerStep['vars'], sig: string, at: number, entered: SysNode[]): Call => {
    const text = args.map(([, v]) => shownMark(v)).find((m) => m !== null);
    const mk = (node: SysNode | null, alias: boolean): Call => ({ sig, node, alias, used: new Set(), top: at, from: at });
    if (text === undefined) return mk(null, false);
    let around: Call | undefined;
    for (let i = live.length - 1; i >= 0 && around === undefined; i--) if (live[i]!.node !== null) around = live[i];
    let node: SysNode | null = null;
    let alias = false;
    if (around === undefined) {
      if (sigOf.get(root) === text && !primary.has(root)) node = root;
    } else if (sigOf.get(around.node!) === text) {
      node = around.node;
      alias = true;
    } else {
      // Breadth first, so a part is preferred to a part of a part that happens to look the same.
      const queue = [...around.node!.children];
      while (queue.length > 0 && node === null) {
        const n = queue.shift()!;
        if (sigOf.get(n) === text && !around.used.has(n) && !primary.has(n)) node = n;
        else queue.push(...n.children);
      }
      if (node !== null) around.used.add(node);
    }
    // A block handed to a call that cannot be placed: the code is not simply walking the drawing.
    if (node === null) strange = true;
    else {
      if (!alias) {
        primary.set(node, { from: at, to: null });
        entered.push(node);
      }
      callsOn.set(node, [...(callsOn.get(node) ?? []), mk(node, alias)]);
      return callsOn.get(node)!.at(-1)!;
    }
    return mk(null, false);
  };

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i]!;
    const frames = s.frames ?? [];
    // Only the innermost calls are kept on very deep runs; such a run is not drawn as a system.
    if ((s.depth ?? frames.length) !== frames.length) return null;
    const sigs = frames.map((f) => `${f.fn}\u0000${JSON.stringify(f.args)}`);
    let k = 0;
    while (k < live.length && k < sigs.length && live[k]!.sig === sigs[k]) k++;
    const returned: SysNode[] = [];
    const entered: SysNode[] = [];
    if (k === live.length && k === sigs.length && k > 0 && i > 0 && RETURN.test(lineAt(i - 1)) && s.line !== steps[i - 1]!.line) {
      // The same picture of the stack, but the line before was a return: that call ended and one
      // exactly like it began (two parts that are the same in every way).
      const gone = live.pop()!;
      close(gone, i - 1, returned);
      while (live.length > 0 && gone.node !== null && live.at(-1)!.node === gone.node) close(live.pop()!, i - 1, returned);
      k = live.length;
    }
    while (live.length > k) close(live.pop()!, i - 1, returned);
    for (let j = k; j < frames.length; j++) live.push(open(frames[j]!.args, sigs[j]!, i, entered));
    if (strange) return null;
    const top = live.at(-1);
    if (top !== undefined) top.top = i;
    const on = live.filter((c) => c.node !== null && !c.alias).map((c) => c.node!);
    perStep.push({ active: on.at(-1) ?? null, waiting: on.slice(0, -1), entered, returned });
  }

  if (!primary.has(root)) return null;
  // A finished run that walked the drawing called once for every block.
  if (end.finished && nodes.some((n) => !primary.has(n))) return null;

  // ---- what each call gave back, as far as the run shows it
  const value = new Map<SysNode, string | null>();
  for (const n of nodes) {
    if (!primary.has(n)) continue;
    let found: string | null = null;
    for (const c of [...(callsOn.get(n) ?? [])].reverse()) {
      found = end.gave?.get(c.top) ?? null;
      if (found !== null) break;
      const text = lineAt(c.top);
      // A line with two returns on it does not say which one ran.
      const path = (text.match(/\breturn\b/g)?.length ?? 0) > 1 ? undefined : (RETURN_PATH.exec(text)?.[1] ?? ARROW_PATH.exec(text)?.[1]);
      if (path === undefined) continue;
      found = numberText(read(path, steps[c.top]!.vars));
      if (found !== null) break;
    }
    value.set(n, found);
  }
  if (end.finished && value.get(root) === null && typeof end.answer === 'number' && Number.isFinite(end.answer)) value.set(root, String(end.answer));
  for (const g of nodes) {
    if (g.children.length === 0 || !g.children.some((c) => primary.has(c) && value.get(c) === null)) continue;
    const mine = callsOn.get(g) ?? [];
    const lastChild = Math.max(...g.children.map((c) => primary.get(c)?.to ?? Infinity));
    const until = primary.get(g)?.to ?? steps.length - 1;
    let list: ReadonlyArray<Shown> | null = null;
    for (let i = lastChild + 1; i <= until && list === null && Number.isFinite(lastChild); i++) {
      if (!mine.some((c) => c.from <= i) || perStep[i]!.active !== g) continue;
      for (const [, v] of steps[i]!.vars) {
        if (v.kind !== 'array' || v.more !== 0 || v.items.length !== g.children.length) continue;
        const texts = v.items.map((x) => numberText(x));
        if (texts.some((t) => t === null)) continue;
        const known = g.children.map((c, at) => [value.get(c) ?? null, texts[at]!] as const).filter(([have]) => have !== null);
        if (known.length > 0 && known.every(([have, seen]) => Number(have) === Number(seen))) list = v.items;
      }
    }
    if (list !== null) g.children.forEach((c, at) => value.get(c) === null && primary.has(c) && value.set(c, numberText(list![at])));
  }

  const last = steps.length - 1;
  const out: SysStep[] = perStep.map((p, i) => {
    const done = new Map<string, string | null>();
    // The last step of a finished run is its end: every call still open has come back.
    const ended = (n: SysNode): boolean => {
      const span = primary.get(n);
      if (span === undefined) return false;
      return span.to !== null ? span.to < i : end.finished && i === last;
    };
    for (const n of nodes) if (ended(n)) done.set(n.id, value.get(n) ?? null);
    const closing = end.finished && i === last;
    return {
      active: closing ? null : (p.active?.id ?? null),
      waiting: closing ? [] : p.waiting.map((n) => n.id),
      entered: p.entered.map((n) => n.id),
      returned: closing ? [...p.returned, ...[p.active, ...[...p.waiting].reverse()].filter((n): n is SysNode => n !== null)].map((n) => n.id) : p.returned.map((n) => n.id),
      values: done,
      failed: end.stopped === true && i === last ? (p.active?.id ?? null) : null,
    };
  });
  return { root, nodes, steps: out };
}
