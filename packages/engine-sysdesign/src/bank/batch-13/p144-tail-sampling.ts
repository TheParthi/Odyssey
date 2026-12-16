import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TailInput {
  readonly traces: ReadonlyArray<{ readonly id: string; readonly ms: number; readonly error: boolean }>;
  readonly slowMs: number;
  readonly percent: number;
  readonly limit: number;
}

const fnv1a = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
};

export function solve(input: TailInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.percent >= 0 && input.percent <= 100) || input.limit < 0) throw new Error('percent must be 0–100 and limit non-negative');
  const byId = (a: { id: string }, b: { id: string }): number => (a.id < b.id ? -1 : 1);
  const errors = input.traces.filter((t) => t.error).sort(byId);
  const slow = input.traces.filter((t) => !t.error && t.ms >= input.slowMs).sort((a, b) => b.ms - a.ms || byId(a, b));
  const sampled = input.traces.filter((t) => !t.error && t.ms < input.slowMs && fnv1a(t.id) % 100 < input.percent).sort(byId);
  const ranked = [...errors.map((t) => `${t.id} (error)`), ...slow.map((t) => `${t.id} (slow)`), ...sampled.map((t) => `${t.id} (sampled)`)];
  rec.step(`candidates: ${ranked.join(', ')}`, { ranked });
  const kept = ranked.slice(0, input.limit);
  rec.step(`keep ${String(kept.length)} of ${String(input.traces.length)} (limit ${String(input.limit)})`, { kept });
  return kept;
}

const traces = [
  { id: 't1', ms: 120, error: false }, { id: 't2', ms: 900, error: false }, { id: 't3', ms: 50, error: true }, { id: 't4', ms: 40, error: false },
  { id: 't5', ms: 1500, error: false }, { id: 't6', ms: 30, error: false }, { id: 't7', ms: 60, error: true },
];

export const p144: BankProblem<TailInput, ReadonlyArray<string>> = {
  id: 'sd-144',
  source: { number: 144, title: 'Apply a Tail-Based Trace Sampling Policy', section: 'Security', topics: ['Distributed Tracing', 'Sampling', 'Observability', 'Sorting'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(144, 'Apply a Tail-Based Trace Sampling Policy', 'Security'),
  statement:
    'After traces complete, a collector decides which to keep. Priority: every trace with an error (by id), then slow traces with ms ≥ slowMs (slowest first, then id), then a deterministic sample of the rest — those with FNV-1a-32(id) mod 100 < percent (by id). Keep at most `limit` traces in that priority order. ' +
    'Return the kept ids as "id (error|slow|sampled)".',
  scenario: 'Storing every trace costs a fortune, but random head sampling throws away the one failing request you need at 3 a.m. Tail sampling decides after seeing how each trace ended.',
  requirements: ['Error > slow > sampled.', 'Deterministic sampling by id.', 'Hard limit.'],
  constraints: ['All spans of a trace are already collected.'],
  input: '{ traces: [{ id, ms, error }], slowMs, percent, limit }',
  output: 'string[]',
  concepts: ['head vs tail sampling', 'priority retention', 'deterministic sampling', 'cost budgets'],
  prerequisites: ['Problem 137 (latency percentiles)'],
  intuition: 'Decide at the end, when you know which traces were interesting. Keep all the bad news first, then the slow ones, then a small random-looking slice of normal traffic for baselines.',
  algorithm: ['Partition into error, slow, rest.', 'Sample the rest by hash.', 'Concatenate by priority; cut at the limit.'],
  pseudocode: ['ranked = errors + slow(desc ms) + [t for t in rest if h(t.id)%100 < p]', 'return ranked[:limit]'],
  solve,
  code: [
    { src: 'const errors = input.traces.filter((t) => t.error).sort(byId);', what: 'Keeps failures first.', why: 'Errors are the traces engineers actually open.', how: 'Highest priority.' },
    { src: 'const slow = input.traces.filter((t) => !t.error && t.ms >= input.slowMs).sort((a, b) => b.ms - a.ms || byId(a, b));', what: 'Slow traces next.', why: 'Latency outliers explain user complaints.', how: 'Slowest first.' },
    { src: 'const sampled = input.traces.filter((t) => !t.error && t.ms < input.slowMs && fnv1a(t.id) % 100 < input.percent).sort(byId);', what: 'Baseline sample.', why: 'Normal traces are needed for comparison.', how: 'Hash of the id, so every collector agrees.' },
    { src: 'const kept = ranked.slice(0, input.limit);', what: 'Budget cut.', why: 'Storage is finite.', how: 'Lowest priority dropped first.', alternative: 'Per-category quotas stop an error storm from crowding out everything else.' },
  ],
  sample: { traces, slowMs: 800, percent: 25, limit: 5 },
  cases: [
    { name: 'mixed traces', kind: 'example', input: { traces, slowMs: 800, percent: 25, limit: 5 }, expected: ['t3 (error)', 't7 (error)', 't5 (slow)', 't2 (slow)', 't1 (sampled)'], why: 't4 was sampled too but fell past the limit.' },
    { name: 'no traces', kind: 'edge', input: { traces: [], slowMs: 800, percent: 25, limit: 5 }, expected: [], why: 'Nothing to keep.' },
    { name: 'error storm', kind: 'failure', input: { traces: [{ id: 'e1', ms: 10, error: true }, { id: 'e2', ms: 10, error: true }, { id: 'e3', ms: 10, error: true }, { id: 's1', ms: 5000, error: false }], slowMs: 800, percent: 0, limit: 2 }, expected: ['e1 (error)', 'e2 (error)'], why: 'The 5-second trace that explains the outage is dropped; quotas per category would keep it.' },
  ],
  invalid: [{ name: 'percent above 100', input: { traces: [], slowMs: 1, percent: 200, limit: 1 }, error: 'percent must be 0–100', why: 'Out of range.' }],
  failureScenarios: ['Error storms crowd out slow traces (the failure case).', 'Tail sampling must buffer whole traces in memory until they finish.'],
  alternatives: [
    { name: 'Head sampling', tradeoff: 'Cheap; blind to errors and latency.' },
    { name: 'Keep everything, short retention', tradeoff: 'Complete; expensive.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: '' },
  mistakes: ['Sampling errors randomly.', 'Random (non-deterministic) sampling across collectors.', 'Applying the limit before ranking.'],
  hints: ['Which traces failed?', 'Which were slow?', 'Which of the rest fall in the sample?'],
  practice: ['Add per-category quotas.', 'Add a rule: always keep traces touching the payments service.'],
  assessment: [
    { competency: 'predictive', prompt: 'limit 0. Result?', options: ['[]', 'errors only'], answer: 0, why: 'Nothing kept.' },
    { competency: 'conceptual', prompt: 'What does tail sampling know that head sampling does not?', answer: 'How the whole trace turned out — its errors and total latency — before deciding to keep it.', why: 'Decision timing.' },
  ],
};
