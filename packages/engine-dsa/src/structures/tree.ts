import { checkInvariants } from '../invariants.js';
import type { Recorder } from '../recorder.js';
import type { Snapshot, TreeNode } from '../types.js';

interface Node {
  value: number;
  left: number | null;
  right: number | null;
}

/**
 * A binary search tree, with both a correct delete and the usual wrong one.
 *
 * `deleteNaive` is not a toy. Replacing a two-child node with the minimum of its **left**
 * subtree instead of its **right** is one of the commonest BST bugs, and it is the interesting
 * kind of bug: the operation is accepted, the result is still a tree, every pointer is valid,
 * and the search-tree property is quietly gone. Nothing short of checking the invariant notices,
 * which is the whole argument of ADR-0015 decision 3.
 */
export class Bst {
  private nodes = new Map<number, Node>();
  private root: number | null = null;
  private nextId = 1;

  constructor(private readonly rec: Recorder) {}

  snapshot(cursor: ReadonlyArray<number> = []): Snapshot {
    const nodes: TreeNode[] = [...this.nodes.entries()].map(([id, n]) => ({
      id,
      value: n.value,
      left: n.left,
      right: n.right,
    }));
    return { kind: 'tree', nodes, root: this.root, cursor };
  }

  private emit(label: string, cursor: ReadonlyArray<number> = []): void {
    const snap = this.snapshot(cursor);
    this.rec.step(label, snap, checkInvariants(snap));
  }

  private allocate(value: number): number {
    const id = this.nextId++;
    this.nodes.set(id, { value, left: null, right: null });
    this.rec.allocate();
    this.rec.write();
    return id;
  }

  insert(value: number): void {
    if (this.root === null) {
      this.root = this.allocate(value);
      this.emit(`the tree was empty, so ${String(value)} becomes the root`, [this.root]);
      return;
    }
    let at = this.root;
    for (;;) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined) return;
      const cmp = this.rec.compare(value, node.value);
      if (cmp === 0) {
        this.emit(`${String(value)} is already here — nothing to insert`, [at]);
        return;
      }
      const goLeft = cmp < 0;
      const side = goLeft ? 'left' : 'right';
      const child = goLeft ? node.left : node.right;
      if (child === null) {
        const id = this.allocate(value);
        if (goLeft) node.left = id;
        else node.right = id;
        this.rec.link();
        this.emit(
          `${String(value)} ${goLeft ? '<' : '>'} ${String(node.value)}, and ${side} is empty — hang it there`,
          [at, id],
        );
        return;
      }
      this.emit(
        `${String(value)} ${goLeft ? '<' : '>'} ${String(node.value)} — go ${side}`,
        [at],
      );
      at = child;
    }
  }

  /** Returns the number of comparisons the search needed, or -1 when absent. */
  search(value: number): number {
    const before = this.rec.counters.comparisons;
    let at = this.root;
    while (at !== null) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined) break;
      const cmp = this.rec.compare(value, node.value);
      if (cmp === 0) {
        this.emit(`found ${String(value)}`, [at]);
        return this.rec.counters.comparisons - before;
      }
      const goLeft = cmp < 0;
      this.emit(
        `${String(value)} ${goLeft ? '<' : '>'} ${String(node.value)} — only the ${goLeft ? 'left' : 'right'} subtree can hold it`,
        [at],
      );
      at = goLeft ? node.left : node.right;
    }
    this.emit(`ran out of tree; ${String(value)} is not here`, []);
    return -1;
  }

  /** The id of the node holding a value, and the id of its parent. */
  private locate(value: number): { id: number | null; parent: number | null } {
    let parent: number | null = null;
    let at = this.root;
    while (at !== null) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined) break;
      const cmp = this.rec.compare(value, node.value);
      if (cmp === 0) return { id: at, parent };
      parent = at;
      at = cmp < 0 ? node.left : node.right;
    }
    return { id: null, parent: null };
  }

  private replaceChild(parent: number | null, oldId: number, newId: number | null): void {
    if (parent === null) {
      this.root = newId;
      this.rec.write();
      return;
    }
    const p = this.nodes.get(parent);
    if (p === undefined) return;
    if (p.left === oldId) p.left = newId;
    else p.right = newId;
    this.rec.link();
  }

  private minOf(startId: number): { id: number; parent: number } {
    let parent = startId;
    let at = startId;
    for (;;) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined || node.left === null) return { id: at, parent };
      parent = at;
      at = node.left;
    }
  }

  private maxOf(startId: number): { id: number; parent: number } {
    let parent = startId;
    let at = startId;
    for (;;) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined || node.right === null) return { id: at, parent };
      parent = at;
      at = node.right;
    }
  }

  /** The correct delete: a two-child node takes the smallest value in its RIGHT subtree. */
  delete(value: number): boolean {
    return this.deleteWith(value, 'right');
  }

  /**
   * The wrong delete, kept deliberately: a two-child node takes the smallest value in its LEFT
   * subtree. Accepted, plausible, and it breaks the ordering silently.
   */
  deleteNaive(value: number): boolean {
    return this.deleteWith(value, 'left');
  }

  private deleteWith(value: number, from: 'left' | 'right'): boolean {
    const { id, parent } = this.locate(value);
    if (id === null) {
      this.emit(`${String(value)} is not in the tree, so there is nothing to delete`, []);
      return false;
    }
    const node = this.nodes.get(id);
    if (node === undefined) return false;
    this.emit(`found ${String(value)} — deciding how to remove it`, [id]);

    if (node.left === null && node.right === null) {
      this.replaceChild(parent, id, null);
      this.nodes.delete(id);
      this.emit(`${String(value)} had no children — detach it`, []);
      return true;
    }
    if (node.left === null || node.right === null) {
      const only = node.left ?? node.right;
      this.replaceChild(parent, id, only);
      this.nodes.delete(id);
      this.emit(
        `${String(value)} had one child — lift that child into its place`,
        only === null ? [] : [only],
      );
      return true;
    }

    // Two children. Which subtree the stand-in comes from is the whole difference.
    if (from === 'right' && node.right !== null) {
      const { id: succId, parent: succParent } = this.minOf(node.right);
      const succ = this.nodes.get(succId);
      if (succ === undefined) return false;
      this.emit(
        `two children — the stand-in must be the smallest value in the RIGHT subtree: ${String(succ.value)}`,
        [succId],
      );
      const succValue = succ.value;
      if (succParent === id) node.right = succ.right;
      else {
        const sp = this.nodes.get(succParent);
        if (sp !== undefined) sp.left = succ.right;
      }
      this.rec.link();
      this.nodes.delete(succId);
      node.value = succValue;
      this.rec.write();
      this.emit(`${String(succValue)} takes the deleted node's place`, [id]);
      return true;
    }

    if (node.left !== null) {
      const { id: standId, parent: standParent } = this.minOf(node.left);
      const stand = this.nodes.get(standId);
      if (stand === undefined) return false;
      this.emit(
        `two children — taking the smallest value in the LEFT subtree instead: ${String(stand.value)}`,
        [standId],
      );
      const standValue = stand.value;
      if (standParent === id) node.left = stand.right;
      else {
        const sp = this.nodes.get(standParent);
        if (sp !== undefined) sp.left = stand.right;
      }
      this.rec.link();
      this.nodes.delete(standId);
      node.value = standValue;
      this.rec.write();
      this.emit(
        `${String(standValue)} takes the deleted node's place — the operation was accepted`,
        [id],
      );
      return true;
    }
    return false;
  }

  /** The largest value in the left subtree: the *other* correct stand-in, for contrast. */
  predecessorOf(value: number): number | null {
    const { id } = this.locate(value);
    if (id === null) return null;
    const node = this.nodes.get(id);
    if (node === undefined || node.left === null) return null;
    const { id: predId } = this.maxOf(node.left);
    return this.nodes.get(predId)?.value ?? null;
  }
}
