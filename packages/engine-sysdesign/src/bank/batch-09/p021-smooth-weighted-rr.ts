import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SwrrInput {
  readonly servers: ReadonlyArray<{ readonly name: string; readonly weight: number }>;
  readonly picks: number;
}

export interface SwrrOutput {
  readonly sequence: ReadonlyArray<string>;
  readonly counts: Readonly<Record<string, number>>;
}

export function solve(input: SwrrInput, rec: Recorder): SwrrOutput {
  for (const s of input.servers) if (!Number.isInteger(s.weight) || s.weight < 0) throw new Error(`${s.name}: weight must be a whole number ≥ 0`);
  const total = input.servers.reduce((t, s) => t + s.weight, 0);
  if (total === 0) throw new Error('At least one server needs a positive weight');
  const current = input.servers.map(() => 0);
  const counts: Record<string, number> = Object.fromEntries(input.servers.map((s) => [s.name, 0]));
  const sequence: string[] = [];
  for (let k = 0; k < input.picks; k++) {
    input.servers.forEach((s, i) => { current[i] = (current[i] ?? 0) + s.weight; });
    let best = 0;
    current.forEach((c, i) => { if (c > (current[best] ?? 0)) best = i; });
    const name = input.servers[best]?.name ?? '';
    const before = [...current];
    current[best] = (current[best] ?? 0) - total;
    sequence.push(name);
    counts[name] = (counts[name] ?? 0) + 1;
    rec.step(`pick ${String(k + 1)}: current [${before.join(', ')}] → ${name}; subtract ${String(total)} → [${current.join(', ')}]`, { current: [...current] });
  }
  return { sequence, counts };
}

const abc = [{ name: 'a', weight: 5 }, { name: 'b', weight: 1 }, { name: 'c', weight: 1 }];

export const p021: BankProblem<SwrrInput, SwrrOutput> = {
  id: 'sd-021',
  source: { number: 21, title: 'Design a Smooth Weighted Round Robin Scheduler', section: 'Load Balancing', topics: ['Load Balancing', 'Scheduling', 'Simulation'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(21, 'Design a Smooth Weighted Round Robin Scheduler', 'Load Balancing'),
  statement:
    'Distribute requests in proportion to integer weights without sending long bursts to the heaviest server. Keep a running score per server. For each pick: add each server’s weight to its score; choose the highest score (lowest index on ties); subtract the total weight from the chosen score. ' +
    'Return the sequence of picks and the count per server.',
  scenario: 'One new large server (weight 5) joins two small ones (weight 1). Plain weighted round robin would send it five requests in a row; a cold cache on that server would then see a burst.',
  requirements: ['Exact proportions over each full cycle.', 'Ties → lowest index.', 'Zero weights are never picked.'],
  constraints: ['Weights are whole numbers ≥ 0, at least one positive.'],
  input: '{ servers: [{ name, weight }], picks }',
  output: '{ sequence[], counts }',
  concepts: ['weighted round robin', 'smoothness', 'deterministic schedulers', 'interleaving'],
  prerequisites: ['Problem 17'],
  intuition: 'Every server earns credit at its weight; whoever has the most credit serves next and pays the whole round’s worth back. Heavy servers earn faster but still have to wait their turn.',
  algorithm: ['score += weight for all.', 'Pick the max score.', 'Its score −= total.'],
  pseudocode: ['for k in picks: for i: cur[i] += w[i]; b = argmax(cur); cur[b] -= W; emit b'],
  solve,
  code: [
    { src: 'input.servers.forEach((s, i) => { current[i] = (current[i] ?? 0) + s.weight; });', what: 'Everyone earns credit.', why: 'Credit accumulates in proportion to weight.', how: 'Add each weight.' },
    { src: 'current.forEach((c, i) => { if (c > (current[best] ?? 0)) best = i; });', what: 'Highest credit serves.', why: 'Spreads picks evenly over time.', how: 'Strict ">" keeps the lowest index on ties.' },
    { src: 'current[best] = (current[best] ?? 0) - total;', what: 'The winner pays.', why: 'Keeps the sum of scores at zero, so proportions are exact over each cycle.', how: 'Subtract the total weight.', alternative: 'Interleaved WRR with a gcd step also smooths, but needs more bookkeeping when weights change.' },
    { src: 'counts[name] = (counts[name] ?? 0) + 1;', what: 'Tallies picks.', why: 'Verifies the proportions.', how: 'Per server.' },
  ],
  sample: { servers: abc, picks: 7 },
  cases: [
    { name: 'weights 5:1:1', kind: 'example', input: { servers: abc, picks: 7 }, expected: { sequence: ['a', 'a', 'b', 'a', 'c', 'a', 'a'], counts: { a: 5, b: 1, c: 1 } }, why: 'b and c are interleaved, not left to the end.' },
    { name: 'single server', kind: 'edge', input: { servers: [{ name: 'x', weight: 3 }], picks: 2 }, expected: { sequence: ['x', 'x'], counts: { x: 2 } }, why: 'Trivial.' },
    { name: 'drained server', kind: 'failure', input: { servers: [{ name: 'a', weight: 1 }, { name: 'b', weight: 0 }], picks: 3 }, expected: { sequence: ['a', 'a', 'a'], counts: { a: 3, b: 0 } }, why: 'Weight 0 removes b from rotation — how servers are drained before maintenance.' },
  ],
  invalid: [{ name: 'all zero', input: { servers: [{ name: 'a', weight: 0 }], picks: 1 }, error: 'positive weight', why: 'Nowhere to send.' }],
  failureScenarios: ['Plain WRR bursts heavy servers (avoided here).', 'Static weights ignore real-time load; a slow heavy server still gets its share.'],
  alternatives: [
    { name: 'Plain weighted RR', tradeoff: 'Simple; bursts.' },
    { name: 'Least requests (problem 19)', tradeoff: 'Reacts to load; needs live counts.' },
  ],
  complexity: { time: 'O(picks × servers)', space: 'O(servers)', note: '' },
  mistakes: ['Subtracting the server’s weight instead of the total.', 'Ties broken inconsistently.', 'Picking zero-weight servers.'],
  hints: ['What does each server earn per pick?', 'Who has the most?', 'What does the winner give back?'],
  practice: ['Run weights 3:2 for 5 picks by hand.', 'Change a weight mid-run and observe.'],
  assessment: [
    { competency: 'predictive', prompt: 'Weights a 2, b 1. First three picks?', options: ['a b a', 'a a b', 'b a a'], answer: 0, why: '[2,1]→a→[-1,1]; [1,2]→b→[1,-1]; [3,0]→a.' },
    { competency: 'conceptual', prompt: 'Why is smoothness useful?', answer: 'It avoids sending bursts to one server, which keeps queues short and caches warm.', why: 'Burst avoidance.' },
  ],
};
