import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BffCall {
  readonly name: string;
  readonly required: boolean;
  /** Milliseconds until the downstream service would answer. */
  readonly latency: number;
  /** Whether the answer, if it arrives, is a success. */
  readonly ok: boolean;
  /** Whether a cached or default value exists for this part. */
  readonly hasFallback: boolean;
}

export interface BffInput {
  readonly deadline: number;
  readonly calls: ReadonlyArray<BffCall>;
}

export interface BffOutput {
  readonly status: 200 | 503;
  readonly parts: ReadonlyArray<{ readonly name: string; readonly source: 'live' | 'fallback' | 'missing' }>;
  readonly degraded: ReadonlyArray<string>;
  readonly latency: number;
}

export function solve(input: BffInput, rec: Recorder): BffOutput {
  if (!(input.deadline > 0)) throw new Error('deadline must be positive');
  let status: 200 | 503 = 200;
  const parts = input.calls.map((c) => {
    if (!(c.latency >= 0)) throw new Error(`${c.name}: latency must be ≥ 0`);
    const live = c.ok && c.latency <= input.deadline;
    const source: 'live' | 'fallback' | 'missing' = live ? 'live' : c.hasFallback ? 'fallback' : 'missing';
    if (!live && c.required) status = 503;
    rec.step(`${c.name}: ${c.latency > input.deadline ? 'missed the deadline' : c.ok ? 'answered' : 'failed'} → ${source}${!live && c.required ? ' (required: whole response fails)' : ''}`, { name: c.name, source });
    return { name: c.name, source };
  });
  const latency = Math.min(input.deadline, Math.max(0, ...input.calls.map((c) => c.latency)));
  const degraded = parts.filter((p) => p.source !== 'live').map((p) => p.name);
  rec.step(`Calls ran in parallel: response after ${String(latency)} ms with status ${String(status)}`, { latency, status });
  return { status, parts, degraded, latency };
}

const call = (name: string, required: boolean, latency: number, ok: boolean, hasFallback: boolean): BffCall => ({ name, required, latency, ok, hasFallback });

export const p112: BankProblem<BffInput, BffOutput> = {
  id: 'sd-112',
  source: { number: 112, title: 'Compose a Partial BFF Response', section: 'Microservices', topics: ['Backend for Frontend', 'Microservices', 'Parallelism', 'Fallback'], difficulty: 'Medium', access: 'free' },
  credit: credit(112, 'Compose a Partial BFF Response', 'Microservices'),
  statement:
    'A backend-for-frontend (BFF) builds one screen from several services, called in parallel with a shared deadline. A part is live if its call succeeds within the deadline; otherwise it uses its fallback if one exists, else it is missing. ' +
    'If any required part is not live the response is 503. Latency = the slowest call, capped at the deadline. Return status, the source of each part, the degraded parts and the latency.',
  scenario: 'A product page needs the product (required), recommendations and reviews (optional). A slow recommendation service must not take the whole page down.',
  requirements: ['Parallel calls, one deadline.', 'Fallback only for parts that are not live.', 'Required failure → 503.'],
  constraints: ['No retries; latencies are known in advance for the simulation.'],
  input: '{ deadline, calls: [{ name, required, latency, ok, hasFallback }] }',
  output: '{ status, parts[], degraded[], latency }',
  concepts: ['BFF pattern', 'graceful degradation', 'deadline budgets', 'fan-out latency'],
  prerequisites: ['Problem 27 (deadline propagation)'],
  intuition: 'The screen is only as slow as its slowest part — unless you stop waiting. Optional parts can be faked; required ones cannot.',
  algorithm: ['For each call decide live / fallback / missing.', 'Any required non-live → 503.', 'Latency = min(deadline, slowest).'],
  pseudocode: ['live = ok and latency <= deadline', 'source = live ? live : fallback ? fallback : missing', 'status = 503 if any required and not live'],
  solve,
  code: [
    { src: 'const live = c.ok && c.latency <= input.deadline;', what: 'Did the part arrive in time and succeed?', why: 'Late answers are as useless as errors to a waiting user.', how: 'Both conditions.' },
    { src: "const source: 'live' | 'fallback' | 'missing' = live ? 'live' : c.hasFallback ? 'fallback' : 'missing';", what: 'Where the part comes from.', why: 'A cached or default value keeps the page usable.', how: 'Fallback only when not live.' },
    { src: 'if (!live && c.required) status = 503;', what: 'Required parts are all-or-nothing.', why: 'A product page without the product is not a page.', how: 'Any required failure.' },
    { src: 'const latency = Math.min(input.deadline, Math.max(0, ...input.calls.map((c) => c.latency)));', what: 'Response time.', why: 'Parallel calls cost the slowest one, and the deadline caps the wait.', how: 'Max, then min with the deadline.', alternative: 'Streaming the page (send what is ready, fill in later) removes the cap’s cost for optional parts.' },
  ],
  sample: { deadline: 200, calls: [call('product', true, 50, true, false), call('recs', false, 300, true, true), call('reviews', false, 80, false, true)] },
  cases: [
    { name: 'degraded but served', kind: 'example', input: { deadline: 200, calls: [call('product', true, 50, true, false), call('recs', false, 300, true, true), call('reviews', false, 80, false, true)] }, expected: { status: 200, parts: [{ name: 'product', source: 'live' }, { name: 'recs', source: 'fallback' }, { name: 'reviews', source: 'fallback' }], degraded: ['recs', 'reviews'], latency: 200 }, why: 'recs is too slow, reviews failed; both have fallbacks.' },
    { name: 'everything fast', kind: 'edge', input: { deadline: 200, calls: [call('product', true, 50, true, false), call('reviews', false, 80, true, false)] }, expected: { status: 200, parts: [{ name: 'product', source: 'live' }, { name: 'reviews', source: 'live' }], degraded: [], latency: 80 }, why: 'Slowest call decides.' },
    { name: 'required part too slow', kind: 'failure', input: { deadline: 100, calls: [call('product', true, 150, true, false), call('reviews', false, 20, true, false)] }, expected: { status: 503, parts: [{ name: 'product', source: 'missing' }, { name: 'reviews', source: 'live' }], degraded: ['product'], latency: 100 }, why: 'No product, no page.' },
  ],
  invalid: [{ name: 'zero deadline', input: { deadline: 0, calls: [] }, error: 'deadline must be positive', why: 'Nothing could ever answer.' }],
  failureScenarios: ['A required service that is slow under load turns into page-wide 503s (the failure case).', 'Stale fallbacks shown without any hint confuse users.'],
  alternatives: [
    { name: 'GraphQL gateway', tradeoff: 'Clients choose fields; partial errors still need a policy.' },
    { name: 'Client calls services directly', tradeoff: 'No BFF to run; more round trips on mobile.' },
  ],
  complexity: { time: 'O(calls)', space: 'O(calls)', note: 'Wall-clock: one deadline, not the sum.' },
  mistakes: ['Adding latencies of parallel calls.', 'Waiting past the deadline for optional parts.', 'Using fallbacks for required data silently.'],
  hints: ['Which calls are late or failed?', 'Which of them have fallbacks?', 'Is any of them required?'],
  practice: ['Mark reviews required and recompute the example.', 'Give each call its own timeout below the deadline.'],
  assessment: [
    { competency: 'predictive', prompt: 'Parallel calls of 40, 90 and 250 ms; deadline 120. Latency?', options: ['120', '250', '380'], answer: 0, why: 'Capped by the deadline.' },
    { competency: 'conceptual', prompt: 'Why separate required and optional parts?', answer: 'So failures of non-essential services degrade the response instead of failing it.', why: 'Graceful degradation.' },
  ],
};
