import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type DrainEvent =
  | { readonly t: number; readonly type: 'start'; readonly request: string }
  | { readonly t: number; readonly type: 'end'; readonly request: string }
  | { readonly t: number; readonly type: 'drain'; readonly backend: string };

export interface DrainInput {
  readonly backends: ReadonlyArray<string>;
  readonly events: ReadonlyArray<DrainEvent>;
}

export interface DrainOutput {
  /** Request → backend it was sent to; requests refused for lack of a backend are absent. */
  readonly assignments: Readonly<Record<string, string>>;
  readonly refused: ReadonlyArray<string>;
  /** Draining backend → the time it became safe to remove (its last request ended). */
  readonly removableAt: Readonly<Record<string, number>>;
}

export function solve(input: DrainInput, rec: Recorder): DrainOutput {
  if (new Set(input.backends).size !== input.backends.length) throw new Error('Backend names must be unique');
  const inFlight = new Map(input.backends.map((b) => [b, new Set<string>()]));
  const draining = new Set<string>();
  const assignments: Record<string, string> = {};
  const refused: string[] = [];
  const removableAt: Record<string, number> = {};
  let cursor = 0;
  let last = -Infinity;
  for (const e of input.events) {
    if (e.t < last) throw new Error('Events must be in time order');
    last = e.t;
    if (e.type === 'drain') {
      if (!inFlight.has(e.backend)) throw new Error(`Unknown backend ${e.backend}`);
      draining.add(e.backend);
      if ((inFlight.get(e.backend)?.size ?? 0) === 0) removableAt[e.backend] = e.t;
      rec.step(`t=${String(e.t)} drain ${e.backend}: no new requests; ${String(inFlight.get(e.backend)?.size ?? 0)} still in flight`, { draining: [...draining] });
    } else if (e.type === 'start') {
      if (assignments[e.request] !== undefined || refused.includes(e.request)) throw new Error(`Request ${e.request} started twice`);
      const active = input.backends.filter((b) => !draining.has(b));
      if (active.length === 0) { refused.push(e.request); rec.step(`t=${String(e.t)} ${e.request} refused: every backend is draining`, { refused }); continue; }
      const backend = active[cursor % active.length] ?? '';
      cursor++;
      assignments[e.request] = backend;
      inFlight.get(backend)?.add(e.request);
      rec.step(`t=${String(e.t)} ${e.request} → ${backend} (round robin over ${active.join(', ')})`, { request: e.request, backend });
    } else {
      const backend = assignments[e.request];
      if (backend === undefined) throw new Error(`Request ${e.request} ended without starting`);
      inFlight.get(backend)?.delete(e.request);
      const left = inFlight.get(backend)?.size ?? 0;
      if (draining.has(backend) && left === 0 && removableAt[backend] === undefined) removableAt[backend] = e.t;
      rec.step(`t=${String(e.t)} ${e.request} done on ${backend}${draining.has(backend) ? ` (draining, ${String(left)} left${left === 0 ? ' — safe to remove' : ''})` : ''}`, { backend, left });
    }
  }
  return { assignments, refused, removableAt };
}

const s = (t: number, request: string): DrainEvent => ({ t, type: 'start', request });
const e = (t: number, request: string): DrainEvent => ({ t, type: 'end', request });
const d = (t: number, backend: string): DrainEvent => ({ t, type: 'drain', backend });

export const p017: BankProblem<DrainInput, DrainOutput> = {
  id: 'sd-017',
  source: { number: 17, title: 'Drain Backends Without Dropping Work', section: 'Load Balancing', topics: ['Load Balancing', 'Deployment', 'State Machine'], difficulty: 'Medium', access: 'free' },
  credit: credit(17, 'Drain Backends Without Dropping Work', 'Load Balancing'),
  statement:
    'A load balancer sends each new request to the next non-draining backend in round-robin order. When a backend is marked draining it gets no new requests but finishes the ones it has. ' +
    'Process a time-ordered list of start, end and drain events and report where each request went, which were refused (every backend draining), and when each draining backend became safe to remove.',
  scenario: 'A deploy replaces servers one at a time. Killing a server with open requests fails those users; the balancer must drain it first and tell the deploy tool exactly when removal is safe.',
  requirements: ['Round robin over active (non-draining) backends, with one shared cursor.', 'A draining backend is removable when it has no requests in flight — immediately if it had none.', 'Refuse new requests only when no backend is active.'],
  constraints: ['Events are in time order.', 'Request ids are unique.'],
  input: '{ backends: string[], events: (start | end | drain)[] }',
  output: '{ assignments, refused, removableAt }',
  concepts: ['connection draining', 'graceful shutdown', 'round robin', 'in-flight tracking'],
  prerequisites: ['Sets and maps'],
  intuition: 'Draining is two separate switches: stop the inflow at once, and wait for the outflow to empty. Removal is safe only when both are done.',
  algorithm: ['Keep a set of in-flight requests per backend and a set of draining backends.', 'start: choose the next active backend round-robin, or refuse.', 'end: remove from its backend; if that backend is draining and now empty, record the time.', 'drain: mark it; if already empty, it is removable now.'],
  pseudocode: ['on drain(b): draining.add(b); if inflight[b] empty: removable[b] = t', 'on start(r): active = backends - draining; if none: refuse; else b = active[cursor++ % |active|]', 'on end(r): inflight[b].remove(r); if b draining and empty: removable[b] = t'],
  solve,
  code: [
    { src: 'if ((inFlight.get(e.backend)?.size ?? 0) === 0) removableAt[e.backend] = e.t;', what: 'An idle backend is removable at once.', why: 'There is nothing to wait for.', how: 'Checked at the drain event itself.' },
    { src: 'const active = input.backends.filter((b) => !draining.has(b));', what: 'The backends that may take new work.', why: 'Draining means no new requests, from the moment it is marked.', how: 'Recomputed on each start so a drain takes effect immediately.' },
    { src: 'const backend = active[cursor % active.length] ?? \'\';', what: 'Round-robin choice.', why: 'Spreads new work evenly across what remains.', how: 'One cursor across changes in the active list; the modulo keeps it in range.', alternative: 'Least-requests (problem 19) would favour the backends with the fewest in flight — better when request costs vary.' },
    { src: 'if (draining.has(backend) && left === 0 && removableAt[backend] === undefined) removableAt[backend] = e.t;', what: 'Records the moment draining finishes.', why: 'This is the signal the deploy tool waits for.', how: 'Only the first time the count reaches zero.' },
  ],
  sample: { backends: ['a', 'b'], events: [s(0, 'r1'), s(1, 'r2'), d(2, 'a'), s(3, 'r3'), e(4, 'r2'), e(6, 'r1'), e(7, 'r3')] },
  cases: [
    { name: 'drain with one request in flight', kind: 'example', input: { backends: ['a', 'b'], events: [s(0, 'r1'), s(1, 'r2'), d(2, 'a'), s(3, 'r3'), e(4, 'r2'), e(6, 'r1')] }, expected: { assignments: { r1: 'a', r2: 'b', r3: 'b' }, refused: [], removableAt: { a: 6 } }, why: 'After the drain new work goes to b; a is safe when r1 ends at 6.' },
    { name: 'drain an idle backend', kind: 'edge', input: { backends: ['a', 'b'], events: [d(0, 'b'), s(1, 'r1')] }, expected: { assignments: { r1: 'a' }, refused: [], removableAt: { b: 0 } }, why: 'Nothing in flight: removable immediately.' },
    { name: 'everything draining', kind: 'failure', input: { backends: ['a'], events: [s(0, 'r1'), d(1, 'a'), s(2, 'r2'), e(3, 'r1')] }, expected: { assignments: { r1: 'a' }, refused: ['r2'], removableAt: { a: 3 } }, why: 'Draining the last backend means refusing work — why deploys keep spare capacity.' },
  ],
  invalid: [
    { name: 'end without start', input: { backends: ['a'], events: [e(0, 'x')] }, error: 'without starting', why: 'Corrupt event log.' },
    { name: 'events out of order', input: { backends: ['a'], events: [s(5, 'x'), s(1, 'y')] }, error: 'time order', why: 'The simulation is sequential.' },
  ],
  failureScenarios: ['A long-lived request (a WebSocket, a large upload) can keep a backend draining for hours; real systems add a drain timeout and then cut it off.', 'Draining too many backends at once overloads the rest.'],
  alternatives: [
    { name: 'Drain with a deadline', tradeoff: 'Bounded deploy time; some requests are cut off at the deadline.' },
    { name: 'Health-check-based removal', tradeoff: 'The server fails its health check on shutdown; simpler, but the balancer notices only after the next check interval.' },
  ],
  complexity: { time: 'O(E · B) for E events and B backends', space: 'O(R + B)', note: 'The active list is rebuilt per start.' },
  mistakes: ['Removing the backend at the drain event.', 'Still routing new requests to a draining backend.', 'Never recording removal for a backend that was idle when drained.'],
  hints: ['Track in-flight requests per backend.', 'Draining changes where new work goes, not old work.', 'When does a draining backend reach zero?'],
  practice: ['Add a drain timeout: at drain + T, force-remove and report the requests cut off.', 'Add an "undrain" event that returns a backend to rotation.'],
  assessment: [
    { competency: 'predictive', prompt: 'Backend a has 3 requests in flight and is drained at t=10; they end at 11, 14, 12. Removable at?', options: ['10', '11', '12', '14'], answer: 3, why: 'When the last one ends.' },
    { competency: 'conceptual', prompt: 'Why not just stop the server and let clients retry?', answer: 'In-flight requests fail; non-idempotent ones may have partly run; retries add load during the deploy.', why: 'Motivation for draining.' },
  ],
};
