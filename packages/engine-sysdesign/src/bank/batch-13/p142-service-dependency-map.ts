import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface Span { readonly id: string; readonly parent: string | null; readonly service: string; readonly error?: boolean }

export interface DepMapOutput { readonly edges: ReadonlyArray<string>; readonly orphans: number }

export function solve(input: { readonly spans: ReadonlyArray<Span> }, rec: Recorder): DepMapOutput {
  const byId = new Map<string, Span>();
  for (const s of input.spans) {
    if (byId.has(s.id)) throw new Error(`Duplicate span id ${s.id}`);
    byId.set(s.id, s);
  }
  const edges = new Map<string, { calls: number; errors: number }>();
  let orphans = 0;
  for (const s of input.spans) {
    if (s.parent === null) continue;
    const p = byId.get(s.parent);
    if (p === undefined) { orphans++; rec.step(`${s.id}: parent ${s.parent} missing → orphan`, { orphans }); continue; }
    if (p.service === s.service) continue;
    const key = `${p.service}->${s.service}`;
    const e = edges.get(key) ?? { calls: 0, errors: 0 };
    edges.set(key, { calls: e.calls + 1, errors: e.errors + (s.error === true ? 1 : 0) });
    rec.step(`${s.id}: ${key}`, { key });
  }
  return { edges: [...edges].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k} calls=${String(v.calls)} errors=${String(v.errors)}`), orphans };
}

const sp = (id: string, parent: string | null, service: string, error = false): Span => ({ id, parent, service, error });
const spans = [sp('s1', null, 'web'), sp('s2', 's1', 'api'), sp('s3', 's2', 'db'), sp('s4', 's2', 'db', true), sp('s5', 's1', 'api'), sp('s6', 's5', 'api'), sp('s7', 's6', 'cache'), sp('s8', 's99', 'db')];

export const p142: BankProblem<{ readonly spans: ReadonlyArray<Span> }, DepMapOutput> = {
  id: 'sd-142',
  source: { number: 142, title: 'Build a Service Dependency Map', section: 'Observability', topics: ['Distributed Tracing', 'Service Maps', 'Aggregation', 'Observability'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(142, 'Build a Service Dependency Map', 'Observability'),
  statement:
    'From trace spans (id, parent id or null, service, error flag) build a service dependency map: every span whose parent belongs to a different service adds one call on the edge parentService->childService (and one error if the child span failed). Calls inside one service are ignored. Spans whose parent is not in the data are orphans. ' +
    'Return edges sorted as "a->b calls=N errors=E" and the orphan count.',
  scenario: 'During an incident the on-call engineer needs to see which services call the failing database and how often those calls fail.',
  requirements: ['Cross-service edges only.', 'Error counts per edge.', 'Duplicate span ids refused.'],
  constraints: ['Spans of many traces may be mixed.'],
  input: '{ spans: [{ id, parent, service, error? }] }',
  output: '{ edges, orphans }',
  concepts: ['trace span trees', 'service maps', 'aggregation', 'context propagation gaps'],
  prerequisites: ['Problem 133 (correlation ids)'],
  intuition: 'Each parent→child link in a trace is one service calling another. Counting those links over many traces draws the architecture as it really runs.',
  algorithm: ['Index spans by id.', 'For each child, look up the parent.', 'Aggregate cross-service links.'],
  pseudocode: ['p = byId[s.parent]; if missing: orphan', 'if p.service != s.service: edge[p.service → s.service]++'],
  solve,
  code: [
    { src: 'if (byId.has(s.id)) throw new Error', what: 'Unique ids.', why: 'Duplicate ids make parent links ambiguous.', how: 'Refuse duplicates.' },
    { src: 'if (p === undefined) { orphans++;', what: 'Orphan detection.', why: 'Missing parents reveal services that drop trace context.', how: 'Parent not in the data.' },
    { src: 'if (p.service === s.service) continue;', what: 'Skips internal spans.', why: 'A map of services shows calls between them.', how: 'Same service, no edge.' },
    { src: 'edges.set(key, { calls: e.calls + 1, errors: e.errors + (s.error === true ? 1 : 0) });', what: 'Aggregates the edge.', why: 'Call volume and error counts drive incident triage.', how: 'Increment counters.', alternative: 'Weighting edges by latency highlights the slowest dependencies.' },
  ],
  sample: { spans },
  cases: [
    { name: 'web, api, db, cache', kind: 'example', input: { spans }, expected: { edges: ['api->cache calls=1 errors=0', 'api->db calls=2 errors=1', 'web->api calls=2 errors=0'], orphans: 1 }, why: 's6 is internal to api; s8’s parent is missing.' },
    { name: 'no spans', kind: 'edge', input: { spans: [] }, expected: { edges: [], orphans: 0 }, why: 'Empty map.' },
    { name: 'a service drops trace headers', kind: 'failure', input: { spans: [sp('a', null, 'gateway'), sp('b', 'x', 'billing')] }, expected: { edges: [], orphans: 1 }, why: 'gateway really calls billing, but without propagated context the edge disappears from the map.' },
  ],
  invalid: [{ name: 'duplicate id', input: { spans: [sp('a', null, 'x'), sp('a', null, 'y')] }, error: 'Duplicate span id', why: 'Ambiguous.' }],
  failureScenarios: ['Broken context propagation hides dependencies (the failure case).', 'Sampling can hide rare edges.'],
  alternatives: [
    { name: 'Network flow logs', tradeoff: 'Sees all traffic; no request-level semantics.' },
    { name: 'Service mesh telemetry', tradeoff: 'No app changes; only network hops.' },
  ],
  complexity: { time: 'O(spans)', space: 'O(spans + edges)', note: '' },
  mistakes: ['Counting same-service calls.', 'Linking by service name instead of span parent.', 'Ignoring orphans.'],
  hints: ['Who is each span’s parent?', 'Are they in different services?', 'Which parents are missing?'],
  practice: ['Add average latency per edge.', 'Detect cycles in the service map.'],
  assessment: [
    { competency: 'predictive', prompt: 'api span with parent api span. Edge added?', options: ['no', 'yes'], answer: 0, why: 'Same service.' },
    { competency: 'conceptual', prompt: 'What do orphan spans usually indicate?', answer: 'A hop that did not propagate trace context, or spans lost to sampling or dropped exports.', why: 'Context gaps.' },
  ],
};
