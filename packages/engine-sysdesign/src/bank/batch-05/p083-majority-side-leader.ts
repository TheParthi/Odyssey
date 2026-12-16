import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PartitionInput {
  readonly nodes: ReadonlyArray<number>;
  /** Links that still work during the partition (undirected). */
  readonly links: ReadonlyArray<readonly [number, number]>;
}

export interface PartitionOutput {
  readonly components: ReadonlyArray<ReadonlyArray<number>>;
  readonly majority: ReadonlyArray<number> | null;
  readonly leader: number | null;
}

export function solve(input: PartitionInput, rec: Recorder): PartitionOutput {
  const nodes = [...input.nodes].sort((a, b) => a - b);
  if (new Set(nodes).size !== nodes.length) throw new Error('Node ids must be unique');
  const adj = new Map<number, number[]>(nodes.map((n) => [n, []]));
  for (const [a, b] of input.links) {
    const la = adj.get(a);
    const lb = adj.get(b);
    if (la === undefined || lb === undefined) throw new Error(`Link ${String(a)}–${String(b)} names an unknown node`);
    la.push(b);
    lb.push(a);
  }
  const seen = new Set<number>();
  const components: number[][] = [];
  for (const s of nodes) {
    if (seen.has(s)) continue;
    const comp: number[] = [];
    const queue = [s];
    seen.add(s);
    while (queue.length > 0) {
      const x = queue.shift() ?? s;
      comp.push(x);
      for (const y of adj.get(x) ?? []) if (!seen.has(y)) { seen.add(y); queue.push(y); }
    }
    comp.sort((a, b) => a - b);
    components.push(comp);
    rec.step(`Side reachable from ${String(s)}: [${comp.join(', ')}] — ${String(comp.length)} of ${String(nodes.length)}`, { comp });
  }
  const majority = components.find((c) => c.length * 2 > nodes.length) ?? null;
  const leader = majority === null ? null : (majority[majority.length - 1] ?? null);
  rec.step(majority === null ? 'No side has a strict majority: nobody may lead' : `Side [${majority.join(', ')}] has a majority; highest id ${String(leader)} leads`, { leader });
  return { components, majority, leader };
}

export const p083: BankProblem<PartitionInput, PartitionOutput> = {
  id: 'sd-083',
  source: { number: 83, title: 'Elect a Leader on the Majority Side', section: 'Distributed System Concepts', topics: ['Network Partitions', 'Leader Election', 'Graph Traversal'], difficulty: 'Medium', access: 'free' },
  credit: credit(83, 'Elect a Leader on the Majority Side', 'Distributed System Concepts'),
  statement:
    'A network partition splits the cluster. Given the links that still work, find the groups of nodes that can reach each other (connected components, each sorted, listed by smallest id). Only a group with more than half of ALL nodes may elect a leader; it picks its highest id. ' +
    'Return the groups, the majority group (or null) and the leader (or null).',
  scenario: 'A 5-node cluster spans two rooms and the link between them fails. Without a majority rule both rooms would elect a leader and accept conflicting writes.',
  requirements: ['Majority is counted against the whole cluster, not the group.', 'At most one group can qualify.', 'Unknown nodes in links are refused.'],
  constraints: ['Reachability is symmetric; no node crashes.'],
  input: '{ nodes, links: [a, b][] }',
  output: '{ components, majority | null, leader | null }',
  concepts: ['network partitions', 'split brain', 'majority quorum', 'availability vs consistency (CAP)'],
  prerequisites: ['BFS / connected components', 'Problem 78'],
  intuition: 'Two groups cannot both hold more than half the nodes. Requiring a majority makes a second leader impossible.',
  algorithm: ['Build the graph of working links.', 'Find connected components with BFS.', 'Pick the component with size > n/2; its highest id leads.'],
  pseudocode: ['components = bfs_all(nodes, links)', 'maj = first(c where 2*|c| > n)', 'leader = max(maj) if maj else null'],
  solve,
  code: [
    { src: 'if (la === undefined || lb === undefined) throw new Error', what: 'Validates links.', why: 'A link to a node not in the cluster is a configuration error.', how: 'Both ends must be known.' },
    { src: 'for (const y of adj.get(x) ?? []) if (!seen.has(y)) { seen.add(y); queue.push(y); }', what: 'Breadth-first search over working links.', why: 'Finds who can still talk to whom.', how: 'Marks nodes when queued so each is visited once.' },
    { src: 'const majority = components.find((c) => c.length * 2 > nodes.length) ?? null;', what: 'The majority test.', why: 'Strictly more than half means no other side can qualify.', how: 'Integer arithmetic avoids rounding.', alternative: 'Weighted votes or a witness node can break ties in even-sized clusters.' },
    { src: 'const leader = majority === null ? null : (majority[majority.length - 1] ?? null);', what: 'Chooses the leader.', why: 'A deterministic rule inside the safe side.', how: 'Highest id of the sorted group.' },
  ],
  sample: { nodes: [1, 2, 3, 4, 5], links: [[1, 2], [2, 3], [4, 5]] },
  cases: [
    { name: 'three against two', kind: 'example', input: { nodes: [1, 2, 3, 4, 5], links: [[1, 2], [2, 3], [4, 5]] }, expected: { components: [[1, 2, 3], [4, 5]], majority: [1, 2, 3], leader: 3 }, why: '3 of 5 is a majority.' },
    { name: 'even split', kind: 'failure', input: { nodes: [1, 2, 3, 4], links: [[1, 2], [3, 4]] }, expected: { components: [[1, 2], [3, 4]], majority: null, leader: null }, why: 'Neither half qualifies: the cluster refuses writes rather than risk split brain.' },
    { name: 'single node', kind: 'edge', input: { nodes: [7], links: [] }, expected: { components: [[7]], majority: [7], leader: 7 }, why: '1 of 1 is a majority.' },
  ],
  invalid: [{ name: 'link to unknown node', input: { nodes: [1, 2], links: [[1, 9]] }, error: 'unknown node', why: 'Bad configuration.' }],
  failureScenarios: ['An even split leaves no leader and the system unavailable (the failure case).', 'Counting majority against the reachable nodes only would let both sides elect.'],
  alternatives: [
    { name: 'Bully election (problem 78)', tradeoff: 'Always elects; unsafe under partitions.' },
    { name: 'Odd cluster sizes / tie-breaker witness', tradeoff: 'Avoids even splits; one more node to run.' },
  ],
  complexity: { time: 'O(n + links)', space: 'O(n + links)', note: '' },
  mistakes: ['Dividing by the group size instead of the cluster size.', 'Accepting exactly half.', 'Electing in every component.'],
  hints: ['Who can talk to whom?', 'How many nodes is “more than half” of the whole cluster?', 'Can two groups both pass?'],
  practice: ['Add a sixth node and find a partition with no majority.', 'Why do clusters prefer 3 or 5 nodes over 4?'],
  assessment: [
    { competency: 'predictive', prompt: '7 nodes split 4 / 3. Which side can elect?', options: ['the 4', 'the 3', 'both', 'neither'], answer: 0, why: '4 × 2 > 7.' },
    { competency: 'conceptual', prompt: 'Why is a 4-node cluster no more partition-tolerant than a 3-node one?', answer: 'Both need a majority group that can lose at most one node; 4 nodes need 3 alive, so a 2–2 split stops everything.', why: 'Odd sizes.' },
  ],
};
