import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface HeartbeatInput {
  /** Seconds between heartbeats each node promises to send. */
  readonly interval: number;
  /** A node that has missed this many heartbeats in a row is declared dead. */
  readonly deadAfter: number;
  readonly now: number;
  readonly lastSeen: ReadonlyArray<{ readonly node: string; readonly at: number }>;
}

export type NodeHealth = 'alive' | 'suspect' | 'dead';

export type HeartbeatOutput = ReadonlyArray<{ readonly node: string; readonly missed: number; readonly status: NodeHealth }>;

export function solve(input: HeartbeatInput, rec: Recorder): HeartbeatOutput {
  const { interval, deadAfter, now } = input;
  if (!(interval > 0)) throw new Error('interval must be positive');
  if (!Number.isInteger(deadAfter) || deadAfter < 1) throw new Error('deadAfter must be a whole number ≥ 1');
  return input.lastSeen.map(({ node, at }) => {
    if (at > now) throw new Error(`${node}: last heartbeat is in the future`);
    const missed = Math.floor((now - at) / interval);
    const status: NodeHealth = missed >= deadAfter ? 'dead' : missed >= 1 ? 'suspect' : 'alive';
    rec.step(`${node}: silent ${String(now - at)} s = ${String(missed)} missed beat(s) → ${status}`, { node, missed, status });
    return { node, missed, status };
  });
}

const sample: HeartbeatInput = {
  interval: 5, deadAfter: 3, now: 100,
  lastSeen: [{ node: 'n1', at: 98 }, { node: 'n2', at: 92 }, { node: 'n3', at: 85 }, { node: 'n4', at: 86 }],
};

export const p077: BankProblem<HeartbeatInput, HeartbeatOutput> = {
  id: 'sd-077',
  source: { number: 77, title: 'Detect Missed Heartbeats', section: 'Distributed System Concepts', topics: ['Heartbeats', 'Failure Detection', 'Distributed Systems'], difficulty: 'Easy', access: 'free' },
  credit: credit(77, 'Detect Missed Heartbeats', 'Distributed System Concepts'),
  statement:
    'Each node promises a heartbeat every `interval` seconds. Given the time each node was last heard from and the current time, compute how many whole heartbeats it has missed (floor of silence ÷ interval) and classify it: alive (0 missed), suspect (1 to deadAfter − 1), dead (deadAfter or more). Refuse heartbeats from the future.',
  scenario: 'A cluster manager must decide which workers to stop sending tasks to. Declaring a worker dead too early wastes work; too late leaves tasks stuck on a crashed machine.',
  requirements: ['missed = floor((now − lastSeen) ÷ interval).', 'Three states, in input order.', 'Refuse a lastSeen later than now.'],
  constraints: ['One shared clock; network delay is folded into the silence.'],
  input: '{ interval, deadAfter, now, lastSeen: [{ node, at }] }',
  output: '[{ node, missed, status }]',
  concepts: ['heartbeats', 'timeout-based failure detection', 'suspect state', 'false positives'],
  prerequisites: ['Integer division'],
  intuition: 'Silence is the only signal. Count how many beats fit in the silence; a short silence is noise, a long one is probably a crash.',
  algorithm: ['For each node: silence = now − at.', 'missed = floor(silence ÷ interval).', 'Classify against 1 and deadAfter.'],
  pseudocode: ['for (node, at) in lastSeen:', '  missed = (now - at) // interval', '  status = dead if missed >= deadAfter else suspect if missed >= 1 else alive'],
  solve,
  code: [
    { src: 'if (at > now) throw new Error', what: 'Rejects a heartbeat from the future.', why: 'It means the clocks disagree, and the count would be negative.', how: 'Compares with now before counting.' },
    { src: 'const missed = Math.floor((now - at) / interval);', what: 'Whole heartbeats missed.', why: 'A partly elapsed interval is not yet a miss.', how: 'Floor of silence over interval.' },
    { src: "missed >= deadAfter ? 'dead' : missed >= 1 ? 'suspect' : 'alive'", what: 'Three-way classification.', why: 'A suspect state lets the system slow down sending work without yet failing over.', how: 'Dead is checked first.', alternative: 'A phi-accrual detector outputs a suspicion level from the history of arrival gaps instead of fixed cut-offs.' },
    { src: 'return { node, missed, status };', what: 'One verdict per node.', why: 'Keeps input order so a dashboard can line them up.', how: 'Built by map.' },
  ],
  sample,
  cases: [
    { name: 'four nodes', kind: 'example', input: sample, expected: [{ node: 'n1', missed: 0, status: 'alive' }, { node: 'n2', missed: 1, status: 'suspect' }, { node: 'n3', missed: 3, status: 'dead' }, { node: 'n4', missed: 2, status: 'suspect' }], why: 'Silences 2, 8, 15 and 14 seconds.' },
    { name: 'heard this very second', kind: 'edge', input: { interval: 5, deadAfter: 3, now: 100, lastSeen: [{ node: 'x', at: 100 }] }, expected: [{ node: 'x', missed: 0, status: 'alive' }], why: 'Zero silence.' },
    { name: 'long garbage-collection pause', kind: 'failure', input: { interval: 5, deadAfter: 3, now: 100, lastSeen: [{ node: 'busy', at: 70 }] }, expected: [{ node: 'busy', missed: 6, status: 'dead' }], why: 'The node is alive but paused 30 s; a timeout detector cannot tell — a false positive.' },
  ],
  invalid: [{ name: 'heartbeat from the future', input: { interval: 5, deadAfter: 3, now: 100, lastSeen: [{ node: 'x', at: 101 }] }, error: 'in the future', why: 'Clock disagreement.' }],
  failureScenarios: ['A paused or overloaded node is declared dead and its work is duplicated (the failure case).', 'A network partition makes healthy nodes look dead to one side only.'],
  alternatives: [
    { name: 'Phi-accrual detector', tradeoff: 'Adapts to jitter; harder to explain.' },
    { name: 'Gossip-based detection (problem 81)', tradeoff: 'No central monitor; slower to agree.' },
  ],
  complexity: { time: 'O(nodes)', space: 'O(nodes)', note: '' },
  mistakes: ['Declaring dead after one missed beat.', 'Rounding up partial intervals.', 'Assuming "dead" is certain.'],
  hints: ['How long has each node been silent?', 'How many intervals is that?', 'Where are the two cut-offs?'],
  practice: ['Pick deadAfter for interval 1 s when GC pauses last up to 4 s.', 'Add a "recovered" event when a dead node beats again.'],
  assessment: [
    { competency: 'predictive', prompt: 'interval 2, deadAfter 4, silent 7 s. Status?', options: ['alive', 'suspect', 'dead'], answer: 1, why: 'floor(7/2) = 3 < 4.' },
    { competency: 'conceptual', prompt: 'Why can a timeout never prove a node has crashed?', answer: 'A slow, paused or partitioned node is indistinguishable from a crashed one by silence alone.', why: 'Limits of failure detection.' },
  ],
};
