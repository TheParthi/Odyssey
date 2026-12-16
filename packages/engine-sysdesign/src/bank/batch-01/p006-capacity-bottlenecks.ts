import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface Stage {
  readonly name: string;
  /** Requests per second this stage can handle in total. */
  readonly capacityRps: number;
  /** Calls this stage receives per incoming request (0.2 = one in five; 3 = three calls each). */
  readonly callsPerRequest: number;
}

export interface CapacityInput {
  readonly offeredRps: number;
  readonly stages: ReadonlyArray<Stage>;
}

export interface CapacityReport {
  readonly stages: ReadonlyArray<{ readonly name: string; readonly loadRps: number; readonly utilisation: number; readonly limitRps: number }>;
  readonly bottleneck: string;
  /** The incoming rate at which the bottleneck reaches 100%. */
  readonly maxSustainableRps: number;
  readonly overloaded: ReadonlyArray<string>;
}

export function solve(input: CapacityInput, rec: Recorder): CapacityReport {
  if (input.stages.length === 0) throw new Error('Give at least one stage');
  if (!(input.offeredRps >= 0)) throw new Error('offeredRps must not be negative');
  const stages = input.stages.map((s) => {
    if (!(s.capacityRps > 0) || !(s.callsPerRequest >= 0)) throw new Error(`${s.name}: capacity must be positive and calls per request not negative`);
    const loadRps = input.offeredRps * s.callsPerRequest;
    const limitRps = s.callsPerRequest === 0 ? Number.MAX_VALUE : s.capacityRps / s.callsPerRequest;
    rec.step(`${s.name}: load ${loadRps.toFixed(1)} of ${String(s.capacityRps)} rps (${((loadRps / s.capacityRps) * 100).toFixed(1)}%); saturates at ${limitRps === Number.MAX_VALUE ? 'never' : `${limitRps.toFixed(1)} incoming rps`}`, { stage: s.name, loadRps, limitRps });
    return { name: s.name, loadRps, utilisation: loadRps / s.capacityRps, limitRps };
  });
  let worst = stages[0];
  for (const s of stages) if (worst === undefined || s.limitRps < worst.limitRps) worst = s;
  if (worst === undefined) throw new Error('unreachable');
  const overloaded = stages.filter((s) => s.utilisation > 1).map((s) => s.name);
  rec.step(`Bottleneck: ${worst.name}, which caps the whole path at ${worst.limitRps.toFixed(1)} rps`, { bottleneck: worst.name, overloaded });
  return { stages, bottleneck: worst.name, maxSustainableRps: worst.limitRps, overloaded };
}

const path = (offeredRps: number): CapacityInput => ({
  offeredRps,
  stages: [
    { name: 'gateway', capacityRps: 5000, callsPerRequest: 1 },
    { name: 'app', capacityRps: 2400, callsPerRequest: 1 },
    { name: 'search', capacityRps: 900, callsPerRequest: 0.3 },
    { name: 'database', capacityRps: 3000, callsPerRequest: 2 },
  ],
});

export const p006: BankProblem<CapacityInput, CapacityReport> = {
  id: 'sd-006',
  source: { number: 6, title: 'Analyze Capacity Bottlenecks', section: 'Core Concepts', topics: ['Scalability', 'Capacity Planning', 'Bottlenecks'], difficulty: 'Medium', access: 'free' },
  credit: credit(6, 'Analyze Capacity Bottlenecks', 'Core Concepts'),
  statement:
    'A request path passes through stages. Each stage has a total capacity in requests per second and receives a number of calls per incoming request (fractions for optional calls, more than 1 for fan-out). ' +
    'For an offered load, compute every stage’s load and utilisation, the bottleneck (the stage that saturates first as load grows), the highest sustainable incoming rate, and any stage already overloaded.',
  scenario: 'A product page calls the app once, search for 30% of views and the database twice. Marketing plans a campaign at 1,800 page views per second. Which component breaks first, and at what rate?',
  requirements: ['Load = offered × calls per request.', 'Limit per stage = capacity ÷ calls per request.', 'The bottleneck is the smallest limit (first listed wins a tie).', 'A stage receiving no calls never limits the path.'],
  constraints: ['Steady average load; no queueing or bursts.', 'Capacities are totals across replicas.'],
  input: '{ offeredRps, stages: [{ name, capacityRps, callsPerRequest }] }',
  output: '{ stages: [{ name, loadRps, utilisation, limitRps }], bottleneck, maxSustainableRps, overloaded }',
  concepts: ['utilisation', 'fan-out amplification', 'bottleneck analysis', 'headroom'],
  prerequisites: ['Problem 2 (Little’s Law) helps but is not required'],
  intuition: 'The busiest stage is not always the slowest one: a fast database called twice per request can saturate before a slow service called once. Divide each capacity by how often the stage is hit.',
  algorithm: ['For each stage compute load and utilisation.', 'Compute the incoming rate at which it saturates: capacity ÷ calls.', 'Pick the smallest limit as the bottleneck.', 'List stages above 100% now.'],
  pseudocode: ['for s in stages: load = R * s.calls; limit = s.cap / s.calls', 'bottleneck = argmin(limit)', 'overloaded = [s where load > s.cap]'],
  solve,
  code: [
    { src: 'const loadRps = input.offeredRps * s.callsPerRequest;', what: 'Traffic reaching the stage.', why: 'Fan-out multiplies traffic; optional calls reduce it.', how: 'Offered rate times calls per incoming request.' },
    { src: 'const limitRps = s.callsPerRequest === 0 ? Number.MAX_VALUE : s.capacityRps / s.callsPerRequest;', what: 'The incoming rate at which this stage is full.', why: 'Comparing limits in the same unit (incoming rps) is what lets stages be compared at all.', how: 'Capacity divided by amplification; an unused stage has no limit.', alternative: 'Compare utilisations at the current load instead — gives the same ranking, but not the breaking point.' },
    { src: 'if (worst === undefined || s.limitRps < worst.limitRps) worst = s;', what: 'Keeps the smallest limit.', why: 'The path can go no faster than its tightest stage.', how: 'Strict "<" keeps the first stage on a tie, so the answer is deterministic.' },
    { src: 'const overloaded = stages.filter((s) => s.utilisation > 1).map((s) => s.name);', what: 'Stages already past capacity.', why: 'At the planned load these fail or queue without bound.', how: 'Utilisation above 1 means more arrives than can be served.' },
  ],
  sample: path(1800),
  cases: [
    { name: 'campaign load', kind: 'example', input: path(1800), expected: { stages: [{ name: 'gateway', loadRps: 1800, utilisation: 0.36, limitRps: 5000 }, { name: 'app', loadRps: 1800, utilisation: 0.75, limitRps: 2400 }, { name: 'search', loadRps: 540, utilisation: 0.6, limitRps: 3000 }, { name: 'database', loadRps: 3600, utilisation: 1.2, limitRps: 1500 }], bottleneck: 'database', maxSustainableRps: 1500, overloaded: ['database'] }, why: 'The database, called twice, saturates at 1,500 page views per second although its raw capacity is the largest but one.' },
    { name: 'a tie', kind: 'edge', input: { offeredRps: 10, stages: [{ name: 'x', capacityRps: 100, callsPerRequest: 1 }, { name: 'y', capacityRps: 200, callsPerRequest: 2 }] }, expected: { stages: [{ name: 'x', loadRps: 10, utilisation: 0.1, limitRps: 100 }, { name: 'y', loadRps: 20, utilisation: 0.1, limitRps: 100 }], bottleneck: 'x', maxSustainableRps: 100, overloaded: [] }, why: 'Equal limits: the first listed is reported.' },
    { name: 'retry storm doubles database calls', kind: 'failure', input: { offeredRps: 1000, stages: [{ name: 'app', capacityRps: 2400, callsPerRequest: 1 }, { name: 'database', capacityRps: 3000, callsPerRequest: 4 }] }, expected: { stages: [{ name: 'app', loadRps: 1000, utilisation: 1000 / 2400, limitRps: 2400 }, { name: 'database', loadRps: 4000, utilisation: 4000 / 3000, limitRps: 750 }], bottleneck: 'database', maxSustainableRps: 750, overloaded: ['database'] }, why: 'Retries raise calls per request, so the same traffic now overloads the database.' },
  ],
  invalid: [
    { name: 'no stages', input: { offeredRps: 1, stages: [] }, error: 'at least one stage', why: 'No path to analyse.' },
    { name: 'zero capacity', input: { offeredRps: 1, stages: [{ name: 'dead', capacityRps: 0, callsPerRequest: 1 }] }, error: 'capacity must be positive', why: 'A dead stage is a failure, not a capacity figure.' },
  ],
  failureScenarios: [
    'Retries after timeouts multiply calls per request exactly when the bottleneck is struggling, moving the breaking point down (see the failure case).',
    'Running near 100% leaves no room for bursts; queueing delay grows sharply above roughly 70–80% utilisation.',
  ],
  alternatives: [
    { name: 'Queueing model (the studio’s designer)', tradeoff: 'Adds latency from utilisation, at the price of distribution assumptions.' },
    { name: 'Load test with production-like traffic', tradeoff: 'Finds the real bottleneck, including ones no diagram shows (locks, connection pools).' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', note: 'One pass over n stages.' },
  mistakes: ['Ranking stages by raw capacity and ignoring fan-out.', 'Planning to 100% utilisation with no headroom.', 'Forgetting optional calls are fractions.'],
  hints: ['How many times does one page view hit each stage?', 'Convert each capacity into "page views per second" it can support.', 'The smallest of those is the answer.'],
  practice: ['Add a cache in front of the database with an 80% hit rate: what is the new bottleneck?', 'How much database capacity is needed to sustain 1,800 with 30% headroom?'],
  assessment: [
    { competency: 'applicative', prompt: 'A stage handles 1,200 rps and is called 3 times per request. Max incoming rps?', options: ['400', '1,200', '3,600', '1,197'], answer: 0, why: '1,200 ÷ 3.' },
    { competency: 'diagnostic', prompt: 'Traffic is unchanged but the database is suddenly overloaded. Name a cause the model can show.', answer: 'Calls per request went up — for example retries, an N+1 query, or a cache that stopped hitting.', why: 'Connects amplification to incidents.' },
  ],
  equal: approx(1e-9),
};
