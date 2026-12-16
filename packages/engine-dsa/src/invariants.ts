import type { InvariantResult, Snapshot } from './types.js';

/**
 * The structural rules, checked after every step rather than assumed.
 *
 * ADR-0015 decision 3: these exist because a data structure has no external authority to
 * corroborate a drawn frame, but it does have rules it must obey. An operation that was
 * *accepted* and left the structure broken is the pedagogically valuable failure, and it is
 * invisible without this.
 */
export function checkInvariants(s: Snapshot): ReadonlyArray<InvariantResult> {
  if (s.kind === 'array') return arrayInvariants(s);
  if (s.kind === 'list') return listInvariants(s);
  return treeInvariants(s);
}

function arrayInvariants(s: Extract<Snapshot, { kind: 'array' }>): ReadonlyArray<InvariantResult> {
  const filled = s.cells.filter((c) => c.value !== null).length;
  return [
    {
      name: 'length fits inside capacity',
      holds: s.length <= s.capacity,
      detail:
        s.length <= s.capacity
          ? `${String(s.length)} of ${String(s.capacity)} slots used`
          : `length ${String(s.length)} exceeds capacity ${String(s.capacity)}`,
    },
    {
      name: 'the used prefix has no gaps',
      holds: filled === s.length,
      detail:
        filled === s.length
          ? `the first ${String(s.length)} slots all hold a value`
          : `${String(s.length)} slots claimed but ${String(filled)} hold a value`,
    },
  ];
}

function listInvariants(s: Extract<Snapshot, { kind: 'list' }>): ReadonlyArray<InvariantResult> {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const seen = new Set<number>();
  let at = s.head;
  let reachable = 0;
  let cyclic = false;
  while (at !== null) {
    if (seen.has(at)) {
      cyclic = true;
      break;
    }
    seen.add(at);
    reachable += 1;
    const node = byId.get(at);
    if (node === undefined) break;
    at = node.next;
  }
  return [
    {
      name: 'following next from head terminates',
      holds: !cyclic,
      detail: cyclic
        ? 'a next pointer leads back to a node already visited — the list has a cycle'
        : `${String(reachable)} node(s) reached before the chain ended`,
    },
    {
      name: 'every node is reachable from head',
      holds: !cyclic && reachable === s.nodes.length,
      detail:
        reachable === s.nodes.length
          ? `all ${String(s.nodes.length)} node(s) are on the chain`
          : `${String(s.nodes.length)} node(s) exist but ${String(reachable)} are reachable — the rest are orphaned`,
    },
  ];
}

function treeInvariants(s: Extract<Snapshot, { kind: 'tree' }>): ReadonlyArray<InvariantResult> {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const walk: number[] = [];
  const seen = new Set<number>();
  let cyclic = false;

  const visit = (id: number | null): void => {
    if (id === null || cyclic) return;
    if (seen.has(id)) {
      cyclic = true;
      return;
    }
    seen.add(id);
    const node = byId.get(id);
    if (node === undefined) return;
    visit(node.left);
    walk.push(node.value);
    visit(node.right);
  };
  visit(s.root);

  let sortedAt = -1;
  for (let i = 1; i < walk.length; i++) {
    const prev = walk[i - 1];
    const cur = walk[i];
    if (prev === undefined || cur === undefined) continue;
    if (prev > cur) {
      sortedAt = i;
      break;
    }
  }
  const sorted = sortedAt === -1;

  return [
    {
      name: 'the tree has no cycle',
      holds: !cyclic,
      detail: cyclic
        ? 'a child pointer leads back to an ancestor — this is no longer a tree'
        : `${String(seen.size)} node(s) visited, each exactly once`,
    },
    {
      name: 'an in-order walk comes out sorted',
      holds: sorted,
      detail: sorted
        ? walk.length === 0
          ? 'the tree is empty, which is sorted'
          : `${walk.join(' → ')}`
        : `${walk.join(' → ')} — ${String(walk[sortedAt - 1] ?? 0)} appears before ${String(walk[sortedAt] ?? 0)}, so the search-tree rule is broken`,
    },
    {
      name: 'every node is reachable from the root',
      holds: !cyclic && seen.size === s.nodes.length,
      detail:
        seen.size === s.nodes.length
          ? `all ${String(s.nodes.length)} node(s) hang off the root`
          : `${String(s.nodes.length)} node(s) exist but ${String(seen.size)} are reachable — the rest are lost`,
    },
  ];
}

/** The in-order values of a tree snapshot. Used by tests and by the inspector. */
export function inOrder(s: Extract<Snapshot, { kind: 'tree' }>): ReadonlyArray<number> {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const out: number[] = [];
  const seen = new Set<number>();
  const visit = (id: number | null): void => {
    if (id === null || seen.has(id)) return;
    seen.add(id);
    const node = byId.get(id);
    if (node === undefined) return;
    visit(node.left);
    out.push(node.value);
    visit(node.right);
  };
  visit(s.root);
  return out;
}

/** Height in edges: a single node is 0, an empty tree is -1. */
export function height(s: Extract<Snapshot, { kind: 'tree' }>): number {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const seen = new Set<number>();
  const depth = (id: number | null): number => {
    if (id === null || seen.has(id)) return -1;
    seen.add(id);
    const node = byId.get(id);
    if (node === undefined) return -1;
    return 1 + Math.max(depth(node.left), depth(node.right));
  };
  return depth(s.root);
}
