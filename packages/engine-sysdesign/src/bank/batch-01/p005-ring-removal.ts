import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/**
 * Positions are given directly (already hashed) so every answer can be checked by hand on a
 * drawing of the ring; which hash function produced them does not change the rule.
 */
export interface RingInput {
  /** Positions run 0 .. ringSize − 1. */
  readonly ringSize: number;
  readonly nodes: ReadonlyArray<{ readonly name: string; readonly position: number }>;
  readonly keys: ReadonlyArray<{ readonly key: string; readonly position: number }>;
  readonly remove: string;
}

export interface Move {
  readonly key: string;
  readonly from: string;
  readonly to: string;
}

/** The owner of a position: the first node at or clockwise after it, wrapping past the top. */
function owner(sorted: ReadonlyArray<{ name: string; position: number }>, position: number): string {
  const next = sorted.find((n) => n.position >= position) ?? sorted[0];
  if (next === undefined) throw new Error('The ring has no nodes');
  return next.name;
}

export function solve(input: RingInput, rec: Recorder): ReadonlyArray<Move> {
  const { ringSize, nodes, keys, remove } = input;
  const inRange = (p: number) => Number.isInteger(p) && p >= 0 && p < ringSize;
  if (!nodes.every((n) => inRange(n.position)) || !keys.every((k) => inRange(k.position))) throw new Error(`Every position must be a whole number from 0 to ${String(ringSize - 1)}`);
  if (new Set(nodes.map((n) => n.position)).size !== nodes.length) throw new Error('Two nodes share a position');
  if (!nodes.some((n) => n.name === remove)) throw new Error(`No node named ${remove}`);
  if (nodes.length < 2) throw new Error('Removing the only node leaves no owner for any key');
  const before = [...nodes].sort((a, b) => a.position - b.position);
  const after = before.filter((n) => n.name !== remove);
  rec.step(`Ring before: ${before.map((n) => `${n.name}@${String(n.position)}`).join(', ')}`, { ring: before.map((n) => n.name) });
  const moves: Move[] = [];
  for (const k of keys) {
    const from = owner(before, k.position);
    const to = owner(after, k.position);
    if (from !== to) moves.push({ key: k.key, from, to });
    rec.step(`${k.key}@${String(k.position)}: ${from} → ${to}${from === to ? ' (stays)' : ' (moves)'}`, { key: k.key, from, to });
  }
  moves.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  rec.step(`${String(moves.length)} of ${String(keys.length)} keys move, all of them from ${remove}`, { moved: moves.length, total: keys.length });
  return moves;
}

const ring = (keys: RingInput['keys'], remove: string): RingInput => ({
  ringSize: 100,
  nodes: [{ name: 'A', position: 10 }, { name: 'B', position: 40 }, { name: 'C', position: 75 }],
  keys,
  remove,
});

export const p005: BankProblem<RingInput, ReadonlyArray<Move>> = {
  id: 'sd-005',
  source: { number: 5, title: 'Find Keys Reassigned After Node Removal', section: 'Core Concepts', topics: ['Consistent Hashing', 'Hashing', 'Distributed Systems'], difficulty: 'Medium', access: 'free' },
  credit: credit(5, 'Find Keys Reassigned After Node Removal', 'Core Concepts'),
  statement:
    'Nodes and keys sit at positions on a hash ring of size R. A key belongs to the first node at or clockwise after its position, wrapping round past R − 1 to 0. ' +
    'When one node is removed, list every key whose owner changes, with its old and new owner, sorted by key name.',
  scenario: 'A cache cluster loses one of three servers. Operations needs to know which cached entries will miss (and hit the database) as their keys move to a neighbour.',
  requirements: ['Apply the clockwise rule with wrap-around, before and after the removal.', 'Report only keys whose owner changes.', 'Refuse out-of-range positions, duplicate node positions, an unknown node, and removing the last node.'],
  constraints: ['Positions are integers in [0, R).', 'One position per node (no virtual nodes in this exercise).'],
  input: '{ ringSize, nodes: [{ name, position }], keys: [{ key, position }], remove }',
  output: '[{ key, from, to }] sorted by key.',
  concepts: ['consistent hashing', 'clockwise ownership', 'minimal remapping', 'virtual nodes (as an extension)'],
  prerequisites: ['Modular arithmetic', 'Sorting'],
  intuition: 'Only the removed node’s arc is orphaned, and its next clockwise neighbour absorbs it. Every other key keeps its owner — that is the whole point of the ring compared with hash mod N.',
  algorithm: ['Sort nodes by position.', 'For each key, find its owner with and without the removed node.', 'Keep keys whose owner differs.', 'Sort the result by key.'],
  pseudocode: ['before = sort(nodes)', 'after = before without removed', 'for k in keys: if owner(before, k) != owner(after, k): emit(k, ...)', 'sort emitted by key'],
  solve,
  code: [
    { src: 'const next = sorted.find((n) => n.position >= position) ?? sorted[0];', what: 'Finds the first node clockwise from the key, wrapping to the lowest node.', why: 'That is the ownership rule of the ring.', how: 'A linear scan of the sorted nodes; when none is at or after the key, the ring wraps to the first.', alternative: 'Binary search over positions makes each lookup O(log n) — what a real implementation with thousands of virtual nodes uses.' },
    { src: "if (new Set(nodes.map((n) => n.position)).size !== nodes.length) throw new Error('Two nodes share a position');", what: 'Rejects colliding node positions.', why: 'With two nodes at one point, ownership would depend on sort order — ambiguous.', how: 'Compares the count of distinct positions with the node count.' },
    { src: 'const after = before.filter((n) => n.name !== remove);', what: 'The ring without the removed node.', why: 'Ownership is recomputed on the new ring, not patched.', how: 'Keeps sort order, so `owner` can be reused unchanged.' },
    { src: 'if (from !== to) moves.push({ key: k.key, from, to });', what: 'Records only real moves.', why: 'The number of moved keys is what the operator pays for (cache misses, data transfer).', how: 'Compares owners before and after.' },
    { src: 'moves.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));', what: 'Orders the answer by key.', why: 'A deterministic order makes answers comparable.', how: 'Plain code-point comparison, so it does not depend on the machine’s locale.' },
  ],
  sample: ring([{ key: 'user:1', position: 5 }, { key: 'user:2', position: 20 }, { key: 'user:3', position: 35 }, { key: 'user:4', position: 60 }, { key: 'user:5', position: 90 }], 'B'),
  cases: [
    { name: 'remove a middle node', kind: 'example', input: ring([{ key: 'k1', position: 20 }, { key: 'k2', position: 35 }, { key: 'k3', position: 60 }], 'B'), expected: [{ key: 'k1', from: 'B', to: 'C' }, { key: 'k2', from: 'B', to: 'C' }], why: 'B’s arc (11–40) goes to C; k3 already belonged to C.' },
    { name: 'wrap-around keys', kind: 'example', input: ring([{ key: 'hi', position: 90 }, { key: 'lo', position: 5 }, { key: 'mid', position: 50 }], 'A'), expected: [{ key: 'hi', from: 'A', to: 'B' }, { key: 'lo', from: 'A', to: 'B' }], why: 'Keys past 75 and before 10 belong to A by wrapping; without A they wrap to B.' },
    { name: 'key exactly on a node', kind: 'edge', input: ring([{ key: 'on-b', position: 40 }, { key: 'on-c', position: 75 }], 'B'), expected: [{ key: 'on-b', from: 'B', to: 'C' }], why: '"At or after" means a key on a node belongs to that node.' },
    { name: 'no keys on the removed node', kind: 'edge', input: ring([{ key: 'x', position: 70 }], 'A'), expected: [], why: 'Removing a node with no keys moves nothing.' },
    { name: 'a node fails', kind: 'failure', input: ring([{ key: 'a', position: 0 }, { key: 'b', position: 10 }, { key: 'c', position: 11 }, { key: 'd', position: 70 }], 'C'), expected: [{ key: 'd', from: 'C', to: 'A' }], why: 'Only C’s keys move, and all to its clockwise neighbour A.' },
  ],
  invalid: [
    { name: 'position outside the ring', input: ring([{ key: 'x', position: 100 }], 'A'), error: 'whole number from 0', why: 'Positions must be in [0, R).' },
    { name: 'unknown node', input: ring([], 'Z'), error: 'No node named Z', why: 'Cannot remove what is not there.' },
  ],
  failureScenarios: [
    'All of the removed node’s load lands on one neighbour, which may overload it — the reason real rings use many virtual nodes per server.',
    'If every cache key on the moved arc misses at once, the database behind it takes a burst of traffic (a mini stampede).',
  ],
  alternatives: [
    { name: 'hash(key) mod N', tradeoff: 'Simplest, but removing one of N nodes remaps about (N−1)/N of all keys instead of about 1/N.' },
    { name: 'Virtual nodes', tradeoff: 'Many positions per server spread the orphaned arc over many neighbours; more memory and a bigger ring to search.' },
    { name: 'Rendezvous (highest random weight) hashing', tradeoff: 'Same minimal movement with no ring, but each lookup scores every node: O(n).' },
  ],
  complexity: { time: 'O(n log n + k·n) here; O(k log n) with binary search', space: 'O(n + k)', note: 'n nodes, k keys.' },
  mistakes: ['Forgetting the wrap-around.', 'Using "strictly after" so keys on a node go to the next one.', 'Assuming keys spread evenly across the remaining nodes.'],
  hints: ['Draw the ring and mark the nodes.', 'Which arc did the removed node own?', 'Who is clockwise from that arc now?', 'Only keys in that arc can move.'],
  practice: ['Add a node D at 55 instead of removing one: which keys move, and from where?', 'Give each server two virtual positions and repeat the removal — where does the load go now?'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why does consistent hashing move fewer keys than hash mod N when a node leaves?', answer: 'Only the departing node’s arc changes owner; every other key’s first clockwise node is unchanged. With mod N almost every key’s remainder changes when N changes.', why: 'The core property.' },
    { competency: 'predictive', prompt: 'Nodes at 10, 40, 75 (A, B, C). A key at 41 — who owns it after removing C?', options: ['A', 'B', 'C', 'Nobody'], answer: 0, why: 'Nothing between 41 and 99, so it wraps to A at 10.' },
  ],
};
