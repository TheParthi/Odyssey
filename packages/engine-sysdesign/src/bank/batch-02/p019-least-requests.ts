import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type RequestOp = { readonly op: 'start'; readonly id: string } | { readonly op: 'end'; readonly id: string };

export interface LeastInput {
  readonly backends: ReadonlyArray<{ readonly name: string; readonly weight: number }>;
  readonly ops: ReadonlyArray<RequestOp>;
}

export type LeastOutput = ReadonlyArray<{ readonly id: string; readonly backend: string }>;

export function solve(input: LeastInput, rec: Recorder): LeastOutput {
  if (input.backends.length === 0) throw new Error('Give at least one backend');
  for (const b of input.backends) if (!(b.weight > 0)) throw new Error(`${b.name}: weight must be positive`);
  const active = new Map(input.backends.map((b) => [b.name, 0]));
  const where = new Map<string, string>();
  const out: Array<{ id: string; backend: string }> = [];
  for (const op of input.ops) {
    if (op.op === 'end') {
      const b = where.get(op.id);
      if (b === undefined) throw new Error(`${op.id} ended but is not running`);
      where.delete(op.id);
      active.set(b, (active.get(b) ?? 1) - 1);
      rec.step(`${op.id} finished on ${b}`, { active: Object.fromEntries(active) });
      continue;
    }
    if (where.has(op.id)) throw new Error(`${op.id} is already running`);
    let best = input.backends[0];
    for (const b of input.backends) {
      if (best === undefined || (active.get(b.name) ?? 0) / b.weight < (active.get(best.name) ?? 0) / best.weight) best = b;
    }
    if (best === undefined) throw new Error('unreachable');
    active.set(best.name, (active.get(best.name) ?? 0) + 1);
    where.set(op.id, best.name);
    out.push({ id: op.id, backend: best.name });
    rec.step(`${op.id} → ${best.name} (load per weight before: ${input.backends.map((b) => `${b.name}=${String(((active.get(b.name) ?? 0) - (b.name === best.name ? 1 : 0)))}/${String(b.weight)}`).join(', ')})`, { id: op.id, backend: best.name, active: Object.fromEntries(active) });
  }
  return out;
}

const s = (id: string): RequestOp => ({ op: 'start', id });
const e = (id: string): RequestOp => ({ op: 'end', id });
const equal = [{ name: 'a', weight: 1 }, { name: 'b', weight: 1 }, { name: 'c', weight: 1 }];

export const p019: BankProblem<LeastInput, LeastOutput> = {
  id: 'sd-019',
  source: { number: 19, title: 'Design a Least Requests Load Balancer', section: 'Load Balancing', topics: ['Load Balancing', 'Scheduling', 'State Management'], difficulty: 'Medium', access: 'free' },
  credit: credit(19, 'Design a Least Requests Load Balancer', 'Load Balancing'),
  statement:
    'Each backend has a weight (relative capacity). Send every new request to the backend with the fewest active requests per unit of weight (active ÷ weight), breaking ties by list order; decrement when a request ends. ' +
    'Process start and end operations in order and return where each request went.',
  scenario: 'Some API calls take 5 ms and some take 5 s. Round robin piles slow calls onto whichever server happens to be next; counting what each server is still working on adapts automatically.',
  requirements: ['Use active ÷ weight, so a weight-2 backend takes twice the load.', 'Ties go to the earliest backend.', 'Refuse non-positive weights, duplicate starts and unknown ends.'],
  constraints: ['Single balancer; counts are exact.'],
  input: '{ backends: [{ name, weight }], ops: (start { id } | end { id })[] }',
  output: '[{ id, backend }] in start order',
  concepts: ['least connections / least requests', 'weighted balancing', 'in-flight state'],
  prerequisites: ['Problem 17 (drain) for in-flight tracking'],
  intuition: 'A backend still busy with many requests is either overloaded or slow — either way, send the next one elsewhere.',
  algorithm: ['Keep an active count per backend.', 'start: pick the lowest active ÷ weight; increment.', 'end: decrement the backend that served it.'],
  pseudocode: ['start(id): b = argmin(active[b] / w[b]); active[b]++; at[id] = b', 'end(id): active[at[id]]--'],
  solve,
  code: [
    { src: 'active.set(b, (active.get(b) ?? 1) - 1);', what: 'Releases the slot when a request ends.', why: 'Slow backends release slowly, so they naturally get less new work.', how: 'Uses the recorded backend for this request id.' },
    { src: 'if (where.has(op.id))', what: 'Refuses a request id that is already running.', why: 'Counting it twice would leave a phantom request on a backend forever.', how: 'Checked before choosing a backend.' },
    { src: '(active.get(b.name) ?? 0) / b.weight < (active.get(best.name) ?? 0) / best.weight', what: 'Compares load per unit of capacity.', why: 'A bigger server should carry proportionally more requests.', how: 'Strict "<" keeps the earliest backend on ties.', alternative: 'Compare cross-multiplied integers (a·w2 < b·w1) to avoid floating-point division; identical here for small numbers.' },
    { src: 'active.set(best.name, (active.get(best.name) ?? 0) + 1);', what: 'Counts the new request.', why: 'The very next decision must see it, or a burst all lands on one backend.', how: 'Updated before the next operation is read.' },
  ],
  sample: { backends: equal, ops: [s('r1'), s('r2'), s('r3'), e('r2'), s('r4'), s('r5')] },
  cases: [
    { name: 'a fast request frees its backend', kind: 'example', input: { backends: equal, ops: [s('r1'), s('r2'), s('r3'), e('r2'), s('r4'), s('r5')] }, expected: [{ id: 'r1', backend: 'a' }, { id: 'r2', backend: 'b' }, { id: 'r3', backend: 'c' }, { id: 'r4', backend: 'b' }, { id: 'r5', backend: 'a' }], why: 'r4 goes to b, freed by r2; r5 then ties at 1 each and takes the first.' },
    { name: 'weights', kind: 'example', input: { backends: [{ name: 'big', weight: 2 }, { name: 'small', weight: 1 }], ops: [s('1'), s('2'), s('3'), s('4')] }, expected: [{ id: '1', backend: 'big' }, { id: '2', backend: 'small' }, { id: '3', backend: 'big' }, { id: '4', backend: 'big' }], why: 'big carries about twice as many: 3 vs 1 after four (2/2 = 1 ties small 1/1, earliest wins).' },
    { name: 'one backend', kind: 'edge', input: { backends: [{ name: 'only', weight: 1 }], ops: [s('x'), s('y')] }, expected: [{ id: 'x', backend: 'only' }, { id: 'y', backend: 'only' }], why: 'No choice to make.' },
    { name: 'a stuck backend stops receiving work', kind: 'failure', input: { backends: [{ name: 'stuck', weight: 1 }, { name: 'ok', weight: 1 }], ops: [s('1'), s('2'), e('2'), s('3'), e('3'), s('4')] }, expected: [{ id: '1', backend: 'stuck' }, { id: '2', backend: 'ok' }, { id: '3', backend: 'ok' }, { id: '4', backend: 'ok' }], why: 'Request 1 never ends, so stuck keeps a count of 1 and loses every tie-free choice.' },
  ],
  invalid: [
    { name: 'zero weight', input: { backends: [{ name: 'a', weight: 0 }], ops: [] }, error: 'weight must be positive', why: 'Division by zero.' },
    { name: 'end of unknown request', input: { backends: equal, ops: [e('ghost')] }, error: 'not running', why: 'Corrupt log.' },
  ],
  failureScenarios: ['A backend that fails instantly has zero active requests and attracts all traffic ("black hole") unless errors are tracked.', 'With many independent balancers each sees only its own counts, so the global picture is approximate.'],
  alternatives: [
    { name: 'Round robin', tradeoff: 'No state; poor when request costs vary.' },
    { name: 'Power of two choices', tradeoff: 'Compares two random backends: nearly as good, O(1), and avoids herding across many balancers.' },
    { name: 'EWMA latency (problem 18)', tradeoff: 'Uses measured speed rather than queue depth; needs tuning.' },
  ],
  complexity: { time: 'O(B) per start, O(1) per end', space: 'O(B + R)', note: 'A heap would make start O(log B).' },
  mistakes: ['Incrementing after the decision for a burst (all land on one backend).', 'Ignoring weights.', 'Forgetting to decrement on errors and timeouts.'],
  hints: ['What number tells you a backend is busy right now?', 'Scale it by capacity.', 'Update it the moment you decide.'],
  practice: ['Replace the scan with a min-heap and keep it correct when requests end.', 'Add error tracking so a fast-failing backend is not favoured.'],
  assessment: [
    { competency: 'predictive', prompt: 'Active counts a=3 (w=2), b=2 (w=1). Next request goes to?', options: ['a', 'b'], answer: 0, why: '1.5 < 2.' },
    { competency: 'diagnostic', prompt: 'One backend gets almost all traffic and almost all errors. Why with least-requests?', answer: 'It fails fast, so it holds no active requests and always looks least loaded.', why: 'The black-hole failure.' },
  ],
};
