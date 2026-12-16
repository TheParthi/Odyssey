import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PlacementInput {
  /** Candidate nodes in the order the placer considers them (a queue). */
  readonly nodes: ReadonlyArray<{ readonly name: string; readonly rack: string }>;
  /** The node doing the write; the first replica goes here. */
  readonly writer: string;
  readonly replicas: number;
}

export interface PlacementOutput {
  readonly placement: ReadonlyArray<string>;
  readonly racksUsed: number;
}

export function solve(input: PlacementInput, rec: Recorder): PlacementOutput {
  const { nodes, writer, replicas } = input;
  const byName = new Map(nodes.map((n) => [n.name, n]));
  if (byName.size !== nodes.length) throw new Error('Node names must be unique');
  const first = byName.get(writer);
  if (first === undefined) throw new Error(`Writer ${writer} is not a known node`);
  if (!Number.isInteger(replicas) || replicas < 1 || replicas > nodes.length) throw new Error(`replicas must be between 1 and ${String(nodes.length)}`);
  const chosen = [first];
  const used = new Set([first.name]);
  const take = (pred: (n: { name: string; rack: string }) => boolean, why: string): void => {
    if (chosen.length >= replicas) return;
    const n = nodes.find((x) => !used.has(x.name) && pred(x));
    if (n === undefined) return;
    chosen.push(n);
    used.add(n.name);
    rec.step(`Replica ${String(chosen.length)} → ${n.name} (rack ${n.rack}): ${why}`, { placement: chosen.map((c) => c.name) });
  };
  rec.step(`Replica 1 → ${first.name} (rack ${first.rack}): the writer itself, so the first copy costs no network hop`, { placement: [first.name] });
  take((n) => n.rack !== first.rack, 'first node on a different rack, so a rack failure cannot take every copy');
  const second = chosen[1];
  if (second !== undefined) take((n) => n.rack === second.rack, 'another node on replica 2’s rack: survives a rack loss while keeping cross-rack traffic to one transfer');
  while (chosen.length < replicas) {
    const before = chosen.length;
    take(() => true, 'next unused node in queue order');
    if (chosen.length === before) break;
  }
  const racksUsed = new Set(chosen.map((c) => c.rack)).size;
  return { placement: chosen.map((c) => c.name), racksUsed };
}

const nodes = [
  { name: 'n1', rack: 'A' }, { name: 'n2', rack: 'A' }, { name: 'n3', rack: 'B' }, { name: 'n4', rack: 'B' }, { name: 'n5', rack: 'C' },
];

export const p072: BankProblem<PlacementInput, PlacementOutput> = {
  id: 'sd-072',
  source: { number: 72, title: 'Place Rack-Aware Replicas', section: 'Storage Systems', topics: ['Distributed File Systems', 'Replication', 'Queue'], difficulty: 'Medium', access: 'free' },
  credit: credit(72, 'Place Rack-Aware Replicas', 'Storage Systems'),
  statement:
    'Place `replicas` copies of a new block. Rule: replica 1 on the writer; replica 2 on the first node (in queue order) on a different rack; replica 3 on another node of replica 2’s rack; any further replicas on the next unused nodes in queue order. ' +
    'Skip a step if no node fits it (the next step still runs). Return the placement and how many racks it uses.',
  scenario: 'A distributed file system must survive a whole rack losing power, but cross-rack bandwidth is scarce. This policy (in the spirit of HDFS’s default) keeps two racks involved with only one cross-rack transfer.',
  requirements: ['Never place two replicas on one node.', 'Use queue order for every choice.', 'Refuse unknown writers and impossible replica counts.'],
  constraints: ['Nodes are healthy and have space; load and disk usage are ignored.'],
  input: '{ nodes: [{ name, rack }], writer, replicas }',
  output: '{ placement: string[], racksUsed }',
  concepts: ['rack awareness', 'replica placement', 'write pipeline bandwidth', 'failure domains'],
  prerequisites: ['Problem 8 (failure domains)'],
  intuition: 'Two copies on different racks protect against a rack failure; putting the third next to the second avoids paying for a second cross-rack copy.',
  algorithm: ['Replica 1: writer.', 'Replica 2: first node on another rack.', 'Replica 3: first other node on replica 2’s rack.', 'More: next unused nodes.'],
  pseudocode: ['r1 = writer', 'r2 = first(n where n.rack != r1.rack)', 'r3 = first(n where n.rack == r2.rack and n unused)', 'rest = next unused nodes'],
  solve,
  code: [
    { src: 'const n = nodes.find((x) => !used.has(x.name) && pred(x));', what: 'Takes the first suitable node in queue order.', why: 'Deterministic placement that a learner can predict.', how: 'Skips nodes already holding a copy.', alternative: 'Real systems pick randomly among suitable nodes, weighted by free space, to spread load.' },
    { src: "take((n) => n.rack !== first.rack, 'first node on a different rack", what: 'The cross-rack copy.', why: 'Survives the loss of the writer’s rack.', how: 'Any rack except the writer’s.' },
    { src: 'if (second !== undefined) take((n) => n.rack === second.rack', what: 'The third copy beside the second.', why: 'Only one cross-rack transfer in the write pipeline.', how: 'Same rack as replica 2, different node.' },
    { src: 'const racksUsed = new Set(chosen.map((c) => c.rack)).size;', what: 'Racks involved.', why: 'At least 2 means a single rack failure leaves a copy.', how: 'Distinct rack names.' },
  ],
  sample: { nodes, writer: 'n1', replicas: 3 },
  cases: [
    { name: 'default three replicas', kind: 'example', input: { nodes, writer: 'n1', replicas: 3 }, expected: { placement: ['n1', 'n3', 'n4'], racksUsed: 2 }, why: 'Writer on A, then B twice.' },
    { name: 'second rack has one node', kind: 'edge', input: { nodes: [{ name: 'a1', rack: 'A' }, { name: 'a2', rack: 'A' }, { name: 'b1', rack: 'B' }], writer: 'a1', replicas: 3 }, expected: { placement: ['a1', 'b1', 'a2'], racksUsed: 2 }, why: 'Rule 3 finds no second B node; the next unused node fills in.' },
    { name: 'single-rack cluster', kind: 'failure', input: { nodes: [{ name: 'x', rack: 'R' }, { name: 'y', rack: 'R' }, { name: 'z', rack: 'R' }], writer: 'y', replicas: 3 }, expected: { placement: ['y', 'x', 'z'], racksUsed: 1 }, why: 'Three copies, one rack: a rack failure loses the block.' },
  ],
  invalid: [{ name: 'more replicas than nodes', input: { nodes, writer: 'n1', replicas: 6 }, error: 'replicas must be between', why: 'Two copies would share a node.' }],
  failureScenarios: ['Racks mislabelled in configuration put "rack-diverse" copies in one rack.', 'Placing by queue order alone ignores full disks and hot nodes.'],
  alternatives: [
    { name: 'All replicas on different racks', tradeoff: 'Survives two rack failures; more cross-rack bandwidth.' },
    { name: 'Erasure coding (problems 73–74)', tradeoff: 'Far less storage overhead; more work to read and repair.' },
  ],
  complexity: { time: 'O(replicas × nodes)', space: 'O(nodes)', note: '' },
  mistakes: ['Placing replica 3 on a third rack and doubling cross-rack writes (a choice, not wrong, but costly).', 'Reusing a node.', 'Ignoring single-rack clusters.'],
  hints: ['Where does the first copy cost nothing?', 'Which failure should copy 2 survive?', 'Where can copy 3 go cheaply?'],
  practice: ['Change the policy to three different racks and compare cross-rack transfers.', 'Add a "full" flag per node and skip full nodes.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why put replica 3 on replica 2’s rack?', answer: 'It still survives a single rack failure while needing only one cross-rack transfer in the write pipeline.', why: 'Bandwidth trade-off.' },
    { competency: 'predictive', prompt: 'Writer n3 (rack B), nodes as in the sample. Replica 2?', options: ['n1', 'n4', 'n5'], answer: 0, why: 'First node not on rack B.' },
  ],
};
