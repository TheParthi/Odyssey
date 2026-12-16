import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BullyInput {
  /** Every node id in the cluster. Higher id = higher priority. */
  readonly nodes: ReadonlyArray<number>;
  readonly alive: ReadonlyArray<number>;
  /** The node that noticed the old leader is gone. */
  readonly initiator: number;
}

export interface BullyOutput {
  readonly leader: number;
  readonly electionMessages: number;
  readonly okMessages: number;
  readonly coordinatorMessages: number;
}

export function solve(input: BullyInput, rec: Recorder): BullyOutput {
  const nodes = [...new Set(input.nodes)].sort((a, b) => a - b);
  if (nodes.length !== input.nodes.length) throw new Error('Node ids must be unique');
  const alive = new Set(input.alive);
  for (const a of alive) if (!nodes.includes(a)) throw new Error(`Alive node ${String(a)} is not in the cluster`);
  if (!alive.has(input.initiator)) throw new Error('The initiator must be alive');
  let electionMessages = 0;
  let okMessages = 0;
  let leader = input.initiator;
  const started = new Set<number>();
  const pending = [input.initiator];
  while (pending.length > 0) {
    pending.sort((a, b) => a - b);
    const s = pending.shift();
    if (s === undefined || started.has(s)) continue;
    started.add(s);
    const higher = nodes.filter((n) => n > s);
    const answering = higher.filter((n) => alive.has(n));
    electionMessages += higher.length;
    okMessages += answering.length;
    rec.step(`${String(s)} sends ELECTION to [${higher.join(', ')}]; OK from [${answering.join(', ')}]`, { s, electionMessages, okMessages });
    if (answering.length === 0) leader = s;
    for (const n of answering) if (!started.has(n)) pending.push(n);
  }
  const coordinatorMessages = alive.size - 1;
  rec.step(`${String(leader)} has no live higher node: it wins and sends COORDINATOR to ${String(coordinatorMessages)} node(s)`, { leader });
  return { leader, electionMessages, okMessages, coordinatorMessages };
}

export const p078: BankProblem<BullyInput, BullyOutput> = {
  id: 'sd-078',
  source: { number: 78, title: 'Elect a Leader with the Bully Rule', section: 'Distributed System Concepts', topics: ['Leader Election', 'Bully Algorithm', 'Distributed Systems'], difficulty: 'Medium', access: 'free' },
  credit: credit(78, 'Elect a Leader with the Bully Rule', 'Distributed System Concepts'),
  statement:
    'Simulate a bully election. A node starting an election sends ELECTION to every node with a higher id (alive or not); each live higher node answers OK and starts its own election. A node that receives no OK becomes leader and sends COORDINATOR to every other live node. ' +
    'Run elections lowest-id first. Return the leader and the number of ELECTION, OK and COORDINATOR messages.',
  scenario: 'Five database replicas need one primary. The old primary (id 5) crashed; replica 2 notices first and starts an election.',
  requirements: ['Messages to dead nodes still count (they are sent and time out).', 'Each node runs at most one election.', 'The initiator must be alive.'],
  constraints: ['No messages are lost between live nodes; no node fails during the election.'],
  input: '{ nodes, alive, initiator }',
  output: '{ leader, electionMessages, okMessages, coordinatorMessages }',
  concepts: ['leader election', 'priority by id', 'message complexity', 'timeouts as failure signals'],
  prerequisites: ['Problem 77 (failure detection)'],
  intuition: 'Bigger ids bully smaller ones out of the race. Whoever finds nobody bigger still alive takes over.',
  algorithm: ['Start with the initiator.', 'Each starter messages all higher ids; live ones reply and become starters.', 'The starter with no reply is leader; it announces itself.'],
  pseudocode: ['pending = [initiator]', 'while pending: s = min(pending)', '  send ELECTION to higher(s); OK from alive higher', '  if none: leader = s', '  pending += alive higher'],
  solve,
  code: [
    { src: 'const higher = nodes.filter((n) => n > s);', what: 'Everyone who outranks the starter.', why: 'Only a higher node can take the leadership away.', how: 'Includes dead nodes, because the sender cannot know.' },
    { src: 'electionMessages += higher.length;', what: 'Counts ELECTION messages.', why: 'The bully algorithm’s weakness is message volume: O(n²) worst case.', how: 'One per higher node.' },
    { src: 'if (answering.length === 0) leader = s;', what: 'Declares the winner.', why: 'No live node outranks it.', how: 'Exactly one starter — the highest live id — gets here.' },
    { src: 'const coordinatorMessages = alive.size - 1;', what: 'The victory announcement.', why: 'Every live node must learn who leads.', how: 'Sent to all live nodes except the leader.', alternative: 'Ring election passes one token around; Raft elects by majority vote with randomised timeouts.' },
  ],
  sample: { nodes: [1, 2, 3, 4, 5], alive: [1, 2, 3, 4], initiator: 2 },
  cases: [
    { name: 'leader 5 crashed, 2 notices', kind: 'example', input: { nodes: [1, 2, 3, 4, 5], alive: [1, 2, 3, 4], initiator: 2 }, expected: { leader: 4, electionMessages: 6, okMessages: 3, coordinatorMessages: 3 }, why: '2 → {3,4,5}; 3 → {4,5}; 4 → {5}.' },
    { name: 'highest node starts', kind: 'edge', input: { nodes: [1, 2, 3], alive: [1, 2, 3], initiator: 3 }, expected: { leader: 3, electionMessages: 0, okMessages: 0, coordinatorMessages: 2 }, why: 'Nobody to ask.' },
    { name: 'almost everything is down', kind: 'failure', input: { nodes: [1, 2, 3], alive: [1], initiator: 1 }, expected: { leader: 1, electionMessages: 2, okMessages: 0, coordinatorMessages: 0 }, why: 'Two messages wait out their timeouts before node 1 can lead.' },
  ],
  invalid: [{ name: 'dead initiator', input: { nodes: [1, 2], alive: [2], initiator: 1 }, error: 'must be alive', why: 'A dead node cannot start anything.' }],
  failureScenarios: ['A partition gives each side its own "highest live node": two leaders (split brain).', 'A flapping high-id node keeps triggering new elections.'],
  alternatives: [
    { name: 'Majority-vote election (Raft)', tradeoff: 'Safe under partitions; needs a majority to be reachable (problem 83).' },
    { name: 'Lease from a coordination service', tradeoff: 'Simple for clients; depends on that service.' },
  ],
  complexity: { time: 'O(n²) messages worst case', space: 'O(n)', note: 'Worst case: the lowest node starts.' },
  mistakes: ['Not counting messages to dead nodes.', 'Letting a lower node win while a higher one is alive.', 'Ignoring partitions.'],
  hints: ['Who can beat the initiator?', 'What does each of them do on receiving ELECTION?', 'Who hears nothing back?'],
  practice: ['Count messages when node 1 starts in a 6-node cluster with all alive.', 'Explain how a partition creates two leaders.'],
  assessment: [
    { competency: 'predictive', prompt: 'Nodes 1–4, all alive, initiator 3. Leader?', options: ['3', '4', '1'], answer: 1, why: '4 answers OK and wins.' },
    { competency: 'conceptual', prompt: 'Why is the bully algorithm unsafe under network partitions?', answer: 'Each side sees a different highest live node and elects it, producing two leaders.', why: 'No majority requirement.' },
  ],
};
