import { checkInvariants } from '../invariants.js';
import type { Recorder } from '../recorder.js';
import type { ListNode, Snapshot } from '../types.js';

/**
 * A singly linked list with real nodes and real pointers.
 *
 * Nodes carry a stable `id` that never changes once allocated, which is what lets the
 * visualisation keep a node's identity across steps instead of redrawing an anonymous box.
 * `push_front` against `push_back` is the whole lesson: both are one line of code and they are
 * not the same cost, and here the difference is a counted walk rather than an assertion.
 */
export class LinkedList {
  private nodes = new Map<number, { value: number; next: number | null }>();
  private head: number | null = null;
  private nextId = 1;

  constructor(private readonly rec: Recorder) {}

  snapshot(cursor: ReadonlyArray<number> = []): Snapshot {
    const nodes: ListNode[] = [...this.nodes.entries()].map(([id, n]) => ({
      id,
      value: n.value,
      next: n.next,
    }));
    return { kind: 'list', nodes, head: this.head, cursor };
  }

  private emit(label: string, cursor: ReadonlyArray<number> = []): void {
    const snap = this.snapshot(cursor);
    this.rec.step(label, snap, checkInvariants(snap));
  }

  private allocate(value: number): number {
    const id = this.nextId++;
    this.nodes.set(id, { value, next: null });
    this.rec.allocate();
    this.rec.write();
    return id;
  }

  /** One allocation, one pointer write, no walk. Constant whatever the length. */
  pushFront(value: number): void {
    const id = this.allocate(value);
    this.emit(`allocate a node holding ${String(value)}`, [id]);
    const node = this.nodes.get(id);
    if (node !== undefined) node.next = this.head;
    this.rec.link();
    this.head = id;
    this.rec.write();
    this.emit(`point the new node at the old head, then move head — no walk needed`, [id]);
  }

  /** No tail pointer, so this walks. The walk is the cost, and it is counted. */
  pushBack(value: number): void {
    const id = this.allocate(value);
    this.emit(`allocate a node holding ${String(value)}`, [id]);
    if (this.head === null) {
      this.head = id;
      this.rec.write();
      this.emit(`the list was empty, so the new node is the head`, [id]);
      return;
    }
    let at = this.head;
    for (;;) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined || node.next === null) break;
      this.emit(`at the node holding ${String(node.value)} — not the last one, keep walking`, [at]);
      at = node.next;
    }
    const last = this.nodes.get(at);
    this.emit(`reached the last node, holding ${String(last?.value ?? 0)}`, [at]);
    if (last !== undefined) last.next = id;
    this.rec.link();
    this.emit(`link it to the new node`, [at, id]);
  }

  find(value: number): number {
    let at = this.head;
    let steps = 0;
    while (at !== null) {
      this.rec.read();
      const node = this.nodes.get(at);
      if (node === undefined) break;
      steps += 1;
      if (this.rec.compare(node.value, value) === 0) {
        this.emit(`found ${String(value)} after following ${String(steps)} pointer(s)`, [at]);
        return steps;
      }
      this.emit(`the node holding ${String(node.value)} is not ${String(value)} — follow next`, [at]);
      at = node.next;
    }
    this.emit(`the chain ended; ${String(value)} is not in the list`, []);
    return -1;
  }

  /** Delete by value, which needs the node *before* it — the reason a singly linked list hurts. */
  delete(value: number): boolean {
    if (this.head === null) {
      this.emit(`the list is empty, so there is nothing to delete`, []);
      return false;
    }
    this.rec.read();
    const headNode = this.nodes.get(this.head);
    if (headNode !== undefined && this.rec.compare(headNode.value, value) === 0) {
      const gone = this.head;
      this.head = headNode.next;
      this.rec.write();
      this.nodes.delete(gone);
      this.emit(`${String(value)} was the head — move head to the next node`, []);
      return true;
    }
    let prev = this.head;
    for (;;) {
      this.rec.read();
      const prevNode = this.nodes.get(prev);
      if (prevNode === undefined || prevNode.next === null) break;
      const curId = prevNode.next;
      this.rec.read();
      const cur = this.nodes.get(curId);
      if (cur === undefined) break;
      if (this.rec.compare(cur.value, value) === 0) {
        prevNode.next = cur.next;
        this.rec.link();
        this.nodes.delete(curId);
        this.emit(
          `skip past ${String(value)} by pointing the previous node at what followed it`,
          [prev],
        );
        return true;
      }
      this.emit(`${String(cur.value)} is not ${String(value)} — keep walking`, [curId]);
      prev = curId;
    }
    this.emit(`walked the whole chain; ${String(value)} is not in the list`, []);
    return false;
  }

  get values(): ReadonlyArray<number> {
    const out: number[] = [];
    const seen = new Set<number>();
    let at = this.head;
    while (at !== null && !seen.has(at)) {
      seen.add(at);
      const node = this.nodes.get(at);
      if (node === undefined) break;
      out.push(node.value);
      at = node.next;
    }
    return out;
  }
}
