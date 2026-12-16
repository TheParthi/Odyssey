import { err, levelTree, randInt, writeLevelTree, type TreeNode } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { LineNote, Parsed, Viz } from '../../types.js';
import { N } from '../maths/kit.js';

export { N, credit } from '../maths/kit.js';
export { randInt, type TreeNode };

/**
 * Shared helpers for the Odyssey Sheet's binary-tree problems (positions 312 onwards).
 *
 * The convention every tree problem built on this kit follows:
 *
 * - **Input is the tree written level by level** (`{ tree }`, plus any other fields): an array of
 *   values with `null` for a missing child, exactly as typed (`1, 2, 3, null, 4`), trailing nulls
 *   dropped, `[]` for an empty tree. The listing builds real nodes `{ val, left, right }` from it
 *   with the eight BUILD lines (2–9), so the code on screen is complete and runnable, and `root`
 *   is the tree from line 10 on.
 * - **Typed input** accepts `null`, `#` or `None` for a missing child, with or without brackets.
 * - **The traced run** keeps a `TreeWorld`: one node per non-null slot of the level array, its id
 *   being that slot's index, with `left`/`right` as ids. `TreeWorld.viz` draws it with the
 *   existing `tree` picture. That picture has one "waiting" row, labelled as a queue in the
 *   interface; problems that use a stack (or the call stack) put it there top first and say so
 *   in the step text.
 * - `BUILD` / `buildNotes(2)` / `traceBuild` are the snippet, its notes and its steps; BUILD's
 *   seventh line (line 8 of the listing) is a closing brace.
 */

const S = String;

/** A tree written level by level: numbers, with null for a missing child. */
export type Level = Array<number | null>;

export interface TreeIn {
  readonly tree: Level;
}

// ───────────────────────────── text ─────────────────────────────

export const TREE_HINT = 'Values level by level, null (or #) for a missing child: 4, 7, -2, null, 5. Write null for an empty tree. Up to 15 nodes, -99 to 99.';

/** The level array of a node tree: breadth-first, null for missing children, trailing nulls dropped. */
export function levelArray(root: TreeNode | null): Level {
  const out: Level = [];
  const queue: Array<TreeNode | null> = [root];
  while (queue.length > 0) {
    const n = queue.shift() ?? null;
    out.push(n === null ? null : n.val);
    if (n !== null) queue.push(n.left, n.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

/** A level array back as text: `4, 7, null, 5`, or `null` for an empty tree. */
export function treeText(tree: ReadonlyArray<number | null>): string {
  return tree.length === 0 ? 'null' : tree.map((v) => (v === null ? 'null' : S(v))).join(', ');
}

/** Node objects from a level array (the same rule BUILD uses). Used by oracles. */
export function rootOf(tree: ReadonlyArray<number | null>): TreeNode | null {
  const nodes = tree.map((v): TreeNode | null => (v === null ? null : { val: v, left: null, right: null }));
  let k = 1;
  for (let i = 0; k < nodes.length; i++) {
    const n = nodes[i];
    if (n === null || n === undefined) continue;
    n.left = nodes[k++] ?? null;
    n.right = nodes[k++] ?? null;
  }
  return nodes[0] ?? null;
}

/** Number of nodes in a level array. */
export const countNodes = (tree: ReadonlyArray<number | null>): number => tree.filter((v) => v !== null).length;

/**
 * The `tree` field: `min`..`max` nodes, each -99..99. Brackets are ignored and `#` / `None` mean
 * null. The result is the canonical level array (trailing nulls dropped, `[]` when empty).
 */
export function parseTree(raw: Readonly<Record<string, string>>, opts: { min?: number | undefined; max?: number | undefined } = {}, field = 'tree'): Parsed<Level> {
  const min = opts.min ?? 0;
  const max = opts.max ?? 15;
  const text = (raw[field] ?? '').replace(/[[\]]/g, ' ').replace(/#|\bnone\b|\bnull\b/gi, 'null');
  const empty = text.trim() === '';
  if (empty && !/\[\s*\]/.test(raw[field] ?? '')) return err(field, 'Enter the tree level by level, e.g. "4, 7, -2, null, 5". Write null for an empty tree.');
  const root = levelTree(empty ? 'null' : text, field, { maxNodes: max, lo: -99, hi: 99 });
  if (!root.ok) return root;
  const tree = levelArray(root.input);
  if (countNodes(tree) < min) return err(field, `The tree needs at least ${S(min)} node(s).`);
  return { ok: true, input: tree };
}

/** A random tree as text: random shapes, sometimes a one-sided chain, sometimes repeated values. */
export function randomTree(rand: () => number, min = 0, max = 15): string {
  const n = randInt(rand, min, max);
  if (n === 0) return 'null';
  const hi = rand() < 0.3 ? 5 : 99;
  const lo = rand() < 0.5 ? -hi : 0;
  const make = (): TreeNode => ({ val: randInt(rand, lo, hi), left: null, right: null });
  const root = make();
  const shape = rand();
  const open: TreeNode[] = [root];
  let last = root;
  for (let k = 1; k < n; k++) {
    const node = make();
    if (shape < 0.15) last.left = node;
    else if (shape < 0.3) last.right = node;
    else {
      const at = randInt(rand, 0, open.length - 1);
      const parent = open[at] ?? root;
      const sides = (['left', 'right'] as const).filter((s) => parent[s] === null);
      const side = sides[randInt(rand, 0, sides.length - 1)] ?? 'left';
      parent[side] = node;
      if (parent.left !== null && parent.right !== null) open.splice(at, 1);
      open.push(node);
    }
    last = node;
  }
  return writeLevelTree(root);
}

// ───────────────────────────── the picture ─────────────────────────────

/** One node as the traced run keeps it: children are other nodes' ids. */
export interface TNode {
  readonly id: number;
  value: number;
  left: number | null;
  right: number | null;
}

export interface Look {
  readonly current?: number | null | undefined;
  readonly visited?: ReadonlyArray<number> | undefined;
  /** The waiting row: a queue front first, or a stack top first. */
  readonly waiting?: ReadonlyArray<number> | undefined;
  readonly output?: ReadonlyArray<ReadonlyArray<number>> | undefined;
}

/** Every node of one run, and the root. Ids are slots of the level array. */
export class TreeWorld {
  readonly nodes: TNode[] = [];
  root: number | null = null;

  get(id: number | null): TNode | undefined {
    return id === null ? undefined : this.nodes.find((n) => n.id === id);
  }

  val(id: number | null): number {
    return this.get(id)?.value ?? 0;
  }

  left(id: number | null): number | null {
    return this.get(id)?.left ?? null;
  }

  right(id: number | null): number | null {
    return this.get(id)?.right ?? null;
  }

  /** `node 7` or `null`, for explanations. */
  label(id: number | null): string {
    return id === null ? 'null' : `node ${S(this.val(id))}`;
  }

  viz(look: Look = {}): Viz {
    return {
      kind: 'tree',
      nodes: this.nodes.map((n) => ({ ...n })),
      root: this.root,
      current: look.current ?? null,
      visited: [...(look.visited ?? [])],
      queue: [...(look.waiting ?? [])],
      output: (look.output ?? []).map((o) => [...o]),
    };
  }
}

/** A world built at once, without steps (for problems whose input is already a node tree). */
export function worldOf(tree: ReadonlyArray<number | null>): TreeWorld {
  const w = new TreeWorld();
  tree.forEach((v, i) => {
    if (v !== null) w.nodes.push({ id: i, value: v, left: null, right: null });
  });
  let k = 1;
  for (let i = 0; k < tree.length; i++) {
    const n = w.get(tree[i] === null ? null : i);
    if (n === undefined) continue;
    n.left = tree[k] === null || k >= tree.length ? null : k;
    k++;
    n.right = tree[k] === null || k >= tree.length ? null : k;
    k++;
  }
  w.root = tree.length > 0 ? 0 : null;
  return w;
}

// ───────────────────────────── the BUILD snippet ─────────────────────────────

/** Builds `root` from `tree` (8 lines; the seventh is a brace). Starts on listing line 2. */
export const BUILD = `  const nodes = tree.map((v) => (v === null ? null : { val: v, left: null, right: null }));
  let k = 1;
  for (let i = 0; k < nodes.length; i++) {
    if (nodes[i] === null) continue;
    nodes[i].left = nodes[k++] ?? null;
    nodes[i].right = nodes[k++] ?? null;
  }
  const root = nodes.length > 0 ? nodes[0] : null;`;

/** The listing line BUILD's closing brace lands on when BUILD starts on line 2. */
export const BUILD_BRACE = 8;

/** Wraps body lines in the solve function. */
export function solveFn(params: string, ...parts: string[]): string {
  return `function solve({ ${params} }) {\n${parts.join('\n')}\n}`;
}

/** Line 1 of every listing built on this kit. */
export function fnNote(does: string, takes = 'tree'): LineNote {
  return N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input; the tree arrives as its level-by-level values.',
    `The input object is destructured into ${takes}; the node objects are built from it inside solve.`,
    'Taking the level array and building the nodes in the listing keeps the whole program visible and runnable.',
    'Every binary-tree exercise here starts from the same eight lines that build the tree.',
  );
}

export function buildNotes(at: number): LineNote[] {
  return [
    N(at, 'Makes one node object per value; a null slot stays null.', 'Every value needs its own node before the links between them can be set.', 'map turns each number into { val, left: null, right: null } and keeps null as it is.', 'Making all nodes first, then linking, avoids a separate queue while building.', 'Turning a level-by-level array into a linked tree.'),
    N(at + 1, 'k points at the slot holding the next child to hand out.', 'Slot 0 is the root, so the first child waiting to be attached sits in slot 1.', 'k only moves forward; every slot after 0 is somebody’s child.', 'A queue of parents does the same job; one counter is enough here.', 'Reading level-order input, as judges and LeetCode write trees.'),
    N(at + 2, 'Walks the slots as parents, in level order, while children remain.', 'Parents take their children in the same order the levels were written.', 'i moves one slot at a time; the loop ends as soon as k passes the last slot.', 'Stopping on k rather than i means the leaves at the end are never visited for nothing.', 'Any parent-then-children pairing over a flat array.'),
    N(at + 3, 'Skips a slot that holds null.', 'A missing node has no children, so it takes no slots from the array.', 'continue jumps to the next i without moving k.', 'Writing out null children for a null parent would make the text twice as long.', 'Level-order formats where nulls have no children listed.'),
    N(at + 4, 'Gives the parent its left child from slot k, then moves k on.', 'The next unused slot always belongs to the earliest parent still missing children.', 'k++ reads the slot and then advances; a slot past the end reads as undefined, turned into null.', '?? null keeps missing trailing children as null instead of undefined.', 'Linking nodes while reading a flat encoding.'),
    N(at + 5, 'Gives the same parent its right child from the next slot.', 'Left comes first in the text, so right is always the slot just after it.', 'Same as the left child: read slot k, then advance k.', 'Two lines, left then right, mirror the order the values were typed.', 'Filling both children of a node in order.'),
    N(at + 7, 'Names the root: slot 0, or null for an empty tree.', 'Everything after this line works from the root alone.', 'An empty array has no slot 0, so the root is null.', 'Checking the length keeps an empty tree from reading undefined.', 'The entry point of every tree algorithm.'),
  ];
}

/** BUILD's steps; returns the world (ids are slots of `tree`). */
export function traceBuild(t: Tracer, tree: ReadonlyArray<number | null>, at = 2): TreeWorld {
  const w = new TreeWorld();
  tree.forEach((v, i) => {
    if (v !== null) w.nodes.push({ id: i, value: v, left: null, right: null });
  });
  w.root = tree.length > 0 ? 0 : null;
  t.emit('nodes', at, tree.length === 0 ? 'No values at all: there are no nodes to make.' : `Make ${S(w.nodes.length)} node object(s) from ${S(tree.length)} slot(s); null slots stay null.`, w.viz(), [['nodes', w.nodes.length]]);
  let k = 1;
  t.emit('start', at + 1, 'k = 1: slot 1 holds the first child waiting for a parent.', w.viz(), [['k', k]]);
  for (let i = 0; ; i++) {
    const more = k < tree.length;
    t.emit('check', at + 2, more ? `i = ${S(i)}, k = ${S(k)}: slot ${S(k)} still needs a parent.` : `k = ${S(k)} is past the last slot: every node has its children.`, w.viz({ current: tree[i] === null || !more ? null : i }), [['i', i], ['k', k]]);
    if (!more) break;
    const n = w.get(tree[i] === null ? null : i);
    t.emit('skip', at + 3, n === undefined ? `Slot ${S(i)} is null: no node, so no children to hand out.` : `Slot ${S(i)} is ${w.label(i)}: it takes the next two slots as children.`, w.viz({ current: n === undefined ? null : i }), [['i', i]]);
    if (n === undefined) continue;
    n.left = k < tree.length && tree[k] !== null ? k : null;
    k++;
    t.emit('left', at + 4, `${w.label(i)}.left = ${n.left === null ? 'null (empty slot)' : w.label(n.left)}; k moves to ${S(k)}.`, w.viz({ current: i }), [['i', i], ['k', k]]);
    n.right = k < tree.length && tree[k] !== null ? k : null;
    k++;
    t.emit('right', at + 5, `${w.label(i)}.right = ${n.right === null ? 'null (empty slot)' : w.label(n.right)}; k moves to ${S(k)}.`, w.viz({ current: i }), [['i', i], ['k', k]]);
  }
  t.emit('root', at + 7, w.root === null ? 'nodes is empty, so root is null: the tree is empty.' : `root is ${w.label(w.root)}; the tree is built.`, w.viz(), [['root', w.root === null ? null : w.val(w.root)]]);
  return w;
}

/** A flat list printed: `[4, 7, 5]`. */
export const fmtList = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;
