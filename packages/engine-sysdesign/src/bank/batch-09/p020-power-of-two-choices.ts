import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface P2cInput {
  readonly servers: number;
  /** The two candidate indexes sampled for each request (given, so runs are repeatable). */
  readonly picks: ReadonlyArray<readonly [number, number]>;
}

export interface P2cOutput {
  readonly loads: ReadonlyArray<number>;
  readonly maxLoad: number;
  /** What happens if each request simply took its first sample. */
  readonly singleChoiceLoads: ReadonlyArray<number>;
  readonly singleChoiceMax: number;
}

export function solve(input: P2cInput, rec: Recorder): P2cOutput {
  if (!Number.isInteger(input.servers) || input.servers < 1) throw new Error('servers must be ≥ 1');
  const loads = Array.from({ length: input.servers }, () => 0);
  const single = Array.from({ length: input.servers }, () => 0);
  for (const [a, b] of input.picks) {
    if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x < input.servers)) throw new Error(`Pick (${String(a)}, ${String(b)}) is out of range`);
    const la = loads[a] ?? 0;
    const lb = loads[b] ?? 0;
    const choice = lb < la || (lb === la && b < a) ? b : a;
    loads[choice] = (loads[choice] ?? 0) + 1;
    single[a] = (single[a] ?? 0) + 1;
    rec.step(`Sample ${String(a)} (load ${String(la)}) and ${String(b)} (load ${String(lb)}) → send to ${String(choice)}; loads [${loads.join(', ')}]`, { loads: [...loads] });
  }
  return { loads, maxLoad: Math.max(...loads), singleChoiceLoads: single, singleChoiceMax: Math.max(...single) };
}

const picks: Array<readonly [number, number]> = [[0, 1], [0, 2], [0, 3], [1, 2], [0, 1], [2, 3]];

export const p020: BankProblem<P2cInput, P2cOutput> = {
  id: 'sd-020',
  source: { number: 20, title: 'Implement Power of Two Choices', section: 'Load Balancing', topics: ['Load Balancing', 'Randomized Algorithms', 'State Management'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(20, 'Implement Power of Two Choices', 'Load Balancing'),
  statement:
    'For each request a balancer samples two servers (the pairs are given so the run is repeatable) and sends the request to the one with fewer active requests; ties go to the lower index. Loads only grow (requests do not finish in this simulation). ' +
    'Return the final loads and maximum, and for comparison the loads if each request had gone to its first sample only.',
  scenario: 'A fleet of 100 balancers cannot share a perfectly up-to-date view of every server. Sampling two servers and picking the less busy gives most of the benefit of “least loaded” at a fraction of the cost.',
  requirements: ['Compare the two sampled loads.', 'Tie → lower index.', 'Validate indexes.'],
  constraints: ['Loads are exact at decision time.'],
  input: '{ servers, picks: [a, b][] }',
  output: '{ loads, maxLoad, singleChoiceLoads, singleChoiceMax }',
  concepts: ['power of two choices', 'randomised load balancing', 'maximum load', 'herd behaviour'],
  prerequisites: ['Problem 19 (least requests)'],
  intuition: 'One random pick lets bad luck pile up; a second look avoids the worst server almost every time.',
  algorithm: ['For each pair: compare loads; send to the smaller; increment.', 'Track the single-choice baseline.'],
  pseudocode: ['for (a, b) in picks: c = argmin(load[a], load[b]); load[c] += 1; single[a] += 1'],
  solve,
  code: [
    { src: 'const choice = lb < la || (lb === la && b < a) ? b : a;', what: 'The two-choice rule.', why: 'Avoids sending to the busier of two random servers.', how: 'Ties go to the lower index for determinism.' },
    { src: 'loads[choice] = (loads[choice] ?? 0) + 1;', what: 'Assigns the request.', why: 'Its load now affects later choices.', how: 'Active requests only grow here.' },
    { src: 'single[a] = (single[a] ?? 0) + 1;', what: 'The one-choice baseline.', why: 'Shows what the second sample buys.', how: 'Always the first sample.' },
    { src: 'maxLoad: Math.max(...loads)', what: 'The busiest server.', why: 'Tail latency follows the busiest server, not the average.', how: 'Maximum of loads.', alternative: 'Full least-loaded selection needs global, fresh state and makes every balancer herd onto the same idle server.' },
  ],
  sample: { servers: 4, picks },
  cases: [
    { name: 'six requests', kind: 'example', input: { servers: 4, picks }, expected: { loads: [2, 1, 2, 1], maxLoad: 2, singleChoiceLoads: [4, 1, 1, 0], singleChoiceMax: 4 }, why: 'The second look halves the worst load.' },
    { name: 'both samples equal', kind: 'edge', input: { servers: 3, picks: [[2, 2]] }, expected: { loads: [0, 0, 1], maxLoad: 1, singleChoiceLoads: [0, 0, 1], singleChoiceMax: 1 }, why: 'Sampling the same server twice is one choice.' },
    { name: 'biased sampler', kind: 'failure', input: { servers: 4, picks: [[0, 1], [0, 1], [0, 1], [0, 1]] }, expected: { loads: [2, 2, 0, 0], maxLoad: 2, singleChoiceLoads: [4, 0, 0, 0], singleChoiceMax: 4 }, why: 'Servers 2 and 3 are never sampled: the method relies on good randomness.' },
  ],
  invalid: [{ name: 'index out of range', input: { servers: 2, picks: [[0, 5]] }, error: 'out of range', why: 'No such server.' }],
  failureScenarios: ['A biased random source never samples some servers (the failure case).', 'Stale load reports make both samples look idle and both get flooded.'],
  alternatives: [
    { name: 'Round robin', tradeoff: 'No state; ignores uneven request costs.' },
    { name: 'Global least-loaded', tradeoff: 'Best balance with fresh state; herds when state is shared and stale.' },
  ],
  complexity: { time: 'O(requests)', space: 'O(servers)', note: 'Expected max load drops from about log n / log log n to log log n.' },
  mistakes: ['Picking the busier server on ties inconsistently.', 'Sampling without replacement assumptions.', 'Using stale loads.'],
  hints: ['What are the two candidates’ loads?', 'Which is smaller?', 'What would one sample have done?'],
  practice: ['Add request completions and replay.', 'Try three choices: how much better is it?'],
  assessment: [
    { competency: 'predictive', prompt: 'Loads [5, 2, 9]; sample (2, 1). Choice?', options: ['1', '2', '0'], answer: 0, why: 'Load 2 < 9.' },
    { competency: 'conceptual', prompt: 'Why is two choices often better than global least-loaded across many balancers?', answer: 'Random sampling spreads balancers’ decisions, while global least-loaded sends them all to the same apparently idle server.', why: 'Herding.' },
  ],
};
