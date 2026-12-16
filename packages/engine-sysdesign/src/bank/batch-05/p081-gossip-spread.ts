import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface GossipInput {
  /** Nodes are numbered 0 … n − 1. */
  readonly n: number;
  readonly start: number;
  /** Crashed nodes: they neither receive nor forward. */
  readonly down: ReadonlyArray<number>;
  readonly maxRounds: number;
}

export interface GossipOutput {
  /** Rounds until every live node knew, or null if that never happened within maxRounds. */
  readonly roundsToAll: number | null;
  /** Informed count before round 1, then after each round run. */
  readonly informedPerRound: ReadonlyArray<number>;
}

export function solve(input: GossipInput, rec: Recorder): GossipOutput {
  const { n, start, maxRounds } = input;
  if (!Number.isInteger(n) || n < 1) throw new Error('n must be a whole number ≥ 1');
  const down = new Set(input.down);
  if (!Number.isInteger(start) || start < 0 || start >= n || down.has(start)) throw new Error('start must be a live node in 0 … n − 1');
  const live = n - [...down].filter((d) => d >= 0 && d < n).length;
  const informed = new Set([start]);
  const informedPerRound = [1];
  for (let r = 0; r < maxRounds && informed.size < live; r++) {
    const offset = 2 ** r % n;
    for (const i of [...informed]) {
      const peer = (i + offset) % n;
      if (!down.has(peer)) informed.add(peer);
    }
    informedPerRound.push(informed.size);
    rec.step(`Round ${String(r + 1)}: every informed node tells node + ${String(offset)} (mod ${String(n)}) → ${String(informed.size)} of ${String(live)} live nodes know`, { informed: [...informed].sort((a, b) => a - b) });
  }
  return { roundsToAll: informed.size === live ? informedPerRound.length - 1 : null, informedPerRound };
}

export const p081: BankProblem<GossipInput, GossipOutput> = {
  id: 'sd-081',
  source: { number: 81, title: 'Simulate Gossip Rumor Spread', section: 'Distributed System Concepts', topics: ['Gossip Protocol', 'Simulation', 'Distributed Systems'], difficulty: 'Medium', access: 'free' },
  credit: credit(81, 'Simulate Gossip Rumor Spread', 'Distributed System Concepts'),
  statement:
    'Simulate push gossip with a fixed peer schedule so the run is repeatable. In round r (counting from 0), every node that already knew the rumour at the start of the round tells node (i + 2^r mod n) mod n. Crashed nodes never learn or forward. ' +
    'Stop when every live node knows or after maxRounds. Return the informed count per round and the rounds needed (null if not everyone learned).',
  scenario: 'A cluster spreads membership changes by gossip instead of a central broadcaster, so no single node is a bottleneck. How many rounds until everyone knows — and what if some nodes are down?',
  requirements: ['Pushes use the informed set as it was at the start of the round.', 'Down nodes are skipped as targets and never forward.', 'roundsToAll counts only rounds actually run.'],
  constraints: ['A deterministic schedule stands in for random peer choice so answers can be checked by hand.'],
  input: '{ n, start, down, maxRounds }',
  output: '{ roundsToAll | null, informedPerRound }',
  concepts: ['epidemic spread', 'logarithmic rounds', 'fan-out', 'why gossip uses random peers'],
  prerequisites: ['Powers of two', 'Modulo'],
  intuition: 'If every informed node tells one new node per round, the informed count doubles: about log₂(n) rounds reach everyone.',
  algorithm: ['informed = {start}.', 'Each round: offset = 2^r mod n; every informed node pushes to i + offset.', 'Record the count; stop when all live nodes know.'],
  pseudocode: ['for r in 0..maxRounds-1 while |informed| < live:', '  for i in snapshot(informed): peer = (i + 2^r % n) % n; if peer not down: informed.add(peer)'],
  solve,
  code: [
    { src: 'const offset = 2 ** r % n;', what: 'This round’s peer distance.', why: 'Doubling distances make each round reach nodes nobody has told yet.', how: 'Reduced mod n.', alternative: 'Real gossip picks peers at random, which avoids the blind spots a fixed schedule has.' },
    { src: 'for (const i of [...informed]) {', what: 'Snapshot of who knew at the start of the round.', why: 'A node told this round only starts forwarding next round.', how: 'Copies the set before adding.' },
    { src: 'if (!down.has(peer)) informed.add(peer);', what: 'Delivers the rumour.', why: 'A crashed node silently drops it.', how: 'Telling a node that already knows is wasted but harmless.' },
    { src: 'informedPerRound.push(informed.size);', what: 'Records progress.', why: 'Shows the doubling curve — or where it stalls.', how: 'One entry per round run.' },
  ],
  sample: { n: 8, start: 0, down: [], maxRounds: 5 },
  cases: [
    { name: 'eight healthy nodes', kind: 'example', input: { n: 8, start: 0, down: [], maxRounds: 5 }, expected: { roundsToAll: 3, informedPerRound: [1, 2, 4, 8] }, why: 'Doubles each round: log₂ 8 = 3.' },
    { name: 'a single node', kind: 'edge', input: { n: 1, start: 0, down: [], maxRounds: 3 }, expected: { roundsToAll: 0, informedPerRound: [1] }, why: 'It already knows.' },
    { name: 'one crashed node creates a blind spot', kind: 'failure', input: { n: 8, start: 0, down: [1], maxRounds: 5 }, expected: { roundsToAll: null, informedPerRound: [1, 1, 2, 4, 4, 4] }, why: 'Round 1 is wasted on node 1; afterwards only even offsets are used, so odd nodes are never reached — a fixed schedule is fragile.' },
  ],
  invalid: [{ name: 'start node is down', input: { n: 4, start: 2, down: [2], maxRounds: 3 }, error: 'live node', why: 'A crashed node cannot start a rumour.' }],
  failureScenarios: ['Deterministic peer choice leaves unreachable nodes after a crash (the failure case).', 'Rumours that are never retired keep consuming bandwidth.'],
  alternatives: [
    { name: 'Random peers, fan-out k', tradeoff: 'Robust to crashes; only probabilistic guarantees.' },
    { name: 'Central broadcast', tradeoff: 'One round; the broadcaster is a bottleneck and single point of failure.' },
  ],
  complexity: { time: 'O(rounds × n)', space: 'O(n)', note: 'Healthy clusters need about log₂ n rounds.' },
  mistakes: ['Letting nodes informed this round forward in the same round.', 'Counting down nodes as needing the rumour.', 'Assuming gossip reaches everyone with certainty.'],
  hints: ['How many nodes know after each round with no failures?', 'Who forwards in a round?', 'With node 1 down, which offsets are left?'],
  practice: ['Run n = 16 healthy and confirm 4 rounds.', 'Change the schedule to (i + r + 1) mod n and compare with the crash.'],
  assessment: [
    { competency: 'predictive', prompt: 'n = 32, no failures. Rounds?', options: ['5', '16', '31'], answer: 0, why: 'Doubling: log₂ 32.' },
    { competency: 'conceptual', prompt: 'Why does real gossip pick peers randomly?', answer: 'Random choices avoid fixed blind spots, so crashed nodes cannot systematically cut others off.', why: 'Robustness.' },
  ],
};
