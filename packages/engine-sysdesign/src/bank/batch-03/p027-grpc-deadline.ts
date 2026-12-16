import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface DeadlineInput {
  /** The client's deadline, measured from t = 0. */
  readonly budgetMs: number;
  /** Whether each service passes the remaining deadline downstream and stops when it is gone. */
  readonly propagate: boolean;
  /** The call chain client → hops[0] → hops[1] → …, each reached after networkMs, then doing workMs. */
  readonly hops: ReadonlyArray<{ readonly service: string; readonly networkMs: number; readonly workMs: number }>;
}

export interface DeadlineOutput {
  readonly status: 'OK' | 'DEADLINE_EXCEEDED';
  /** First service that found the deadline already passed (propagating only). */
  readonly stoppedAt: string | null;
  /** Work done after the client had already given up. */
  readonly wastedWorkMs: number;
}

export function solve(input: DeadlineInput, rec: Recorder): DeadlineOutput {
  if (!(input.budgetMs > 0)) throw new Error('budgetMs must be positive');
  const deadline = input.budgetMs;
  let now = 0;
  let wasted = 0;
  for (const h of input.hops) {
    if (!(h.networkMs >= 0) || !(h.workMs >= 0)) throw new Error(`${h.service}: times must not be negative`);
    now += h.networkMs;
    if (input.propagate && now >= deadline) {
      rec.step(`t=${String(now)} ${h.service} receives the call with ${String(deadline - now)} ms left → refuses at once (DEADLINE_EXCEEDED), nothing further runs`, { now, stoppedAt: h.service });
      return { status: 'DEADLINE_EXCEEDED', stoppedAt: h.service, wastedWorkMs: wasted };
    }
    const start = now;
    now += h.workMs;
    const late = Math.max(0, now - Math.max(start, deadline));
    wasted += late;
    rec.step(`t=${String(start)}–${String(now)} ${h.service} works ${String(h.workMs)} ms${late > 0 ? ` (${String(late)} ms of it after the client gave up)` : ''}; deadline at ${String(deadline)}`, { now, wasted });
  }
  const status = now <= deadline ? 'OK' : 'DEADLINE_EXCEEDED';
  rec.step(`Chain done at t=${String(now)}: ${status}`, { now, status });
  return { status, stoppedAt: null, wastedWorkMs: wasted };
}

const chain = [
  { service: 'gateway', networkMs: 5, workMs: 10 },
  { service: 'orders', networkMs: 5, workMs: 60 },
  { service: 'inventory', networkMs: 5, workMs: 40 },
  { service: 'pricing', networkMs: 5, workMs: 30 },
];

export const p027: BankProblem<DeadlineInput, DeadlineOutput> = {
  id: 'sd-027',
  source: { number: 27, title: 'Propagate a gRPC Deadline', section: 'Caching', topics: ['gRPC', 'Deadlines', 'Cancellation'], difficulty: 'Medium', access: 'free' },
  credit: credit(27, 'Propagate a gRPC Deadline', 'Caching'),
  statement:
    'A client calls a chain of services with a deadline budgetMs from t = 0. Each hop is reached after its networkMs and then does workMs of work. With propagation, every service receives the remaining time and, if it is already zero or less on arrival, refuses immediately so nothing downstream runs. ' +
    'Without propagation every hop runs regardless. Report the status, where the chain stopped (if it did), and how much work ran after the deadline had passed.',
  scenario: 'During a slowdown, the mobile app times out after 100 ms but the backend keeps working on abandoned requests for another 200 ms, doubling load exactly when capacity is shortest.',
  requirements: ['Deadline is absolute (t = budgetMs), not a per-hop timeout.', 'A service arriving at or after the deadline does no work.', 'Work running past the deadline counts as wasted.'],
  constraints: ['A simple chain (no fan-out); work is not interrupted once started.'],
  input: '{ budgetMs, propagate, hops: [{ service, networkMs, workMs }] }',
  output: '{ status, stoppedAt, wastedWorkMs }',
  concepts: ['deadlines vs timeouts', 'deadline propagation', 'cancellation', 'wasted work under overload'],
  prerequisites: ['Problem 2 (Little’s Law) for why wasted work raises concurrency'],
  intuition: 'Once the caller has given up, every millisecond spent downstream is load with no customer. Passing the deadline along lets each service know when to stop.',
  algorithm: ['Advance time by each hop’s network delay.', 'If propagating and the deadline has passed, stop.', 'Otherwise do the work and count any part after the deadline as wasted.', 'Status: OK if finished by the deadline.'],
  pseudocode: ['now = 0', 'for h in hops:', '  now += h.net', '  if propagate and now >= D: return EXCEEDED at h', '  wasted += overlap(now, now + h.work, after D); now += h.work', 'return now <= D ? OK : EXCEEDED'],
  solve,
  code: [
    { src: 'now += h.networkMs;', what: 'Time passes on the wire before the hop can start.', why: 'Network time spends the same budget as work.', how: 'Added before the arrival check.' },
    { src: 'if (input.propagate && now >= deadline) {', what: 'The propagated check on arrival.', why: 'A service told "0 ms left" should not start work nobody will read.', how: 'In gRPC the remaining deadline travels in the grpc-timeout header.', alternative: 'Per-hop fixed timeouts — simpler, but they do not shrink as time is used up upstream, so the chain can exceed the client’s budget.' },
    { src: 'const late = Math.max(0, now - Math.max(start, deadline));', what: 'Work after the deadline.', why: 'This is the load the system carries for no one.', how: 'The overlap of [start, now] with [deadline, ∞).' },
    { src: "const status = now <= deadline ? 'OK' : 'DEADLINE_EXCEEDED';", what: 'The client’s view.', why: 'Finishing exactly at the deadline still counts as in time.', how: 'Compares the end time with the absolute deadline.' },
  ],
  sample: { budgetMs: 100, propagate: true, hops: chain },
  cases: [
    { name: 'propagation stops the chain', kind: 'example', input: { budgetMs: 100, propagate: true, hops: chain }, expected: { status: 'DEADLINE_EXCEEDED', stoppedAt: 'pricing', wastedWorkMs: 25 }, why: 'inventory starts at 85 and runs to 125 (25 ms late); pricing arrives at 130 and refuses.' },
    { name: 'no propagation: all work runs', kind: 'failure', input: { budgetMs: 100, propagate: false, hops: chain }, expected: { status: 'DEADLINE_EXCEEDED', stoppedAt: null, wastedWorkMs: 25 + 30 }, why: 'pricing’s 30 ms also run for nobody.' },
    { name: 'enough budget', kind: 'edge', input: { budgetMs: 160, propagate: true, hops: chain }, expected: { status: 'OK', stoppedAt: null, wastedWorkMs: 0 }, why: 'Finishes at exactly 160.' },
  ],
  invalid: [{ name: 'zero budget', input: { budgetMs: 0, propagate: true, hops: chain }, error: 'budgetMs', why: 'A call that can never succeed.' }],
  failureScenarios: ['Retries downstream that ignore the remaining deadline multiply wasted work.', 'Clock skew is avoided because gRPC sends a relative timeout, not an absolute time — each hop converts it with its own clock.'],
  alternatives: [
    { name: 'Interrupting work in progress (cancellation)', tradeoff: 'Saves even more, but needs cooperative checks inside the work.' },
    { name: 'Hedged requests', tradeoff: 'Reduce tail latency by sending a second copy; increase load — must respect the deadline too.' },
  ],
  complexity: { time: 'O(hops)', space: 'O(1)', note: 'One pass.' },
  mistakes: ['Giving each hop the full original timeout.', 'Starting work with 0 ms left.', 'Retrying after the deadline.'],
  hints: ['Write the arrival time at each hop.', 'Compare it with the client’s deadline, not a per-hop limit.', 'What should a service do with no time left?'],
  practice: ['Add a 5 ms safety margin: each service refuses if less than 5 ms remain. What changes?', 'Make inventory and pricing run in parallel after orders and recompute.'],
  assessment: [
    { competency: 'predictive', prompt: 'Budget 50, hops (net 10, work 30) then (net 10, work 30), propagating. Where does it stop?', options: ['First hop', 'Second hop', 'It succeeds'], answer: 1, why: 'Second hop arrives at 50 ≥ 50.' },
    { competency: 'conceptual', prompt: 'Why is a deadline better than per-hop timeouts in a chain?', answer: 'It is one absolute budget shared by the chain, so time used upstream shrinks what is left downstream; per-hop timeouts can add up to more than the client waits.', why: 'Core idea.' },
  ],
};
