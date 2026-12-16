import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CorrelationInput {
  /** One entry per service hop, in call order; `from` is the index of the caller (null for the entry point). */
  readonly hops: ReadonlyArray<{ readonly service: string; readonly from: number | null; readonly id: string | null }>;
}

export interface CorrelationOutput {
  readonly rootId: string;
  readonly missing: ReadonlyArray<string>;
  readonly mismatched: ReadonlyArray<string>;
  readonly ok: boolean;
}

export function solve(input: CorrelationInput, rec: Recorder): CorrelationOutput {
  const roots = input.hops.filter((h) => h.from === null);
  if (roots.length !== 1) throw new Error(`Exactly one entry hop (from = null) is needed; found ${String(roots.length)}`);
  const root = roots[0];
  if (root === undefined || root.id === null || root.id === '') throw new Error('The entry hop must carry a correlation id');
  const rootId = root.id;
  const missing: string[] = [];
  const mismatched: string[] = [];
  input.hops.forEach((h, i) => {
    if (h.from !== null && (h.from < 0 || h.from >= i)) throw new Error(`${h.service}: caller index must point to an earlier hop`);
    if (h.from === null) return;
    const caller = input.hops[h.from]?.service ?? '?';
    if (h.id === null || h.id === '') missing.push(h.service);
    else if (h.id !== rootId) mismatched.push(h.service);
    rec.step(`${caller} → ${h.service}: id ${h.id ?? 'none'} ${h.id === rootId ? '✓' : h.id === null || h.id === '' ? '(lost)' : '(new id: trace broken)'}`, { service: h.service });
  });
  return { rootId, missing, mismatched, ok: missing.length === 0 && mismatched.length === 0 };
}

const hop = (service: string, from: number | null, id: string | null) => ({ service, from, id });

export const p133: BankProblem<CorrelationInput, CorrelationOutput> = {
  id: 'sd-133',
  source: { number: 133, title: 'Audit Correlation ID Propagation', section: 'Observability', topics: ['Correlation IDs', 'Observability', 'Context Propagation', 'Arrays'], difficulty: 'Easy', access: 'free' },
  credit: credit(133, 'Audit Correlation ID Propagation', 'Observability'),
  statement:
    'A request enters at one service, which assigns a correlation id; every downstream call must pass the same id along. Given the hops (service, caller index, id seen in its logs), list services that logged no id (missing) and services that logged a different id (mismatched). ' +
    'Exactly one hop has no caller and it must carry an id.',
  scenario: 'A customer reports a failed order. Support searches the logs by the request’s correlation id and finds the gateway and order service — but the payment service’s logs never show up.',
  requirements: ['Compare every non-entry hop with the entry id.', 'Callers must be earlier hops.', 'Report in hop order.'],
  constraints: ['Ids are opaque strings.'],
  input: '{ hops: [{ service, from, id }] }',
  output: '{ rootId, missing[], mismatched[], ok }',
  concepts: ['correlation ids', 'context propagation', 'log search across services', 'instrumentation gaps'],
  prerequisites: ['Arrays'],
  intuition: 'One id ties every log line of a request together. Any hop that drops or replaces it cuts the request’s story in two.',
  algorithm: ['Find the single entry hop and its id.', 'For each other hop: none → missing; different → mismatched.'],
  pseudocode: ['root = the hop with from = null', 'for h in hops (not root): if not h.id: missing += h elif h.id != root.id: mismatched += h'],
  solve,
  code: [
    { src: 'if (roots.length !== 1) throw new Error', what: 'Exactly one entry point.', why: 'The id is created once, at the edge.', how: 'Counts hops without a caller.' },
    { src: "if (h.id === null || h.id === '') missing.push(h.service);", what: 'Hops that lost the id.', why: 'Usually a client library or a queue hop that does not forward headers.', how: 'Null or empty.' },
    { src: 'else if (h.id !== rootId) mismatched.push(h.service);', what: 'Replaced ids.', why: 'A service generating its own id splits the trace.', how: 'Compared with the entry id.', alternative: 'W3C Trace Context (traceparent header) standardises propagation so libraries forward it automatically.' },
    { src: 'return { rootId, missing, mismatched, ok: missing.length === 0 && mismatched.length === 0 };', what: 'The audit verdict.', why: 'ok means one search finds the whole request.', how: 'Both lists empty.' },
  ],
  sample: { hops: [hop('gateway', null, 'abc'), hop('orders', 0, 'abc'), hop('payments', 1, 'abc'), hop('email', 1, null)] },
  cases: [
    { name: 'email worker drops the id', kind: 'example', input: { hops: [hop('gateway', null, 'abc'), hop('orders', 0, 'abc'), hop('payments', 1, 'abc'), hop('email', 1, null)] }, expected: { rootId: 'abc', missing: ['email'], mismatched: [], ok: false }, why: 'Typical: an async hop through a queue.' },
    { name: 'single service', kind: 'edge', input: { hops: [hop('monolith', null, 'r1')] }, expected: { rootId: 'r1', missing: [], mismatched: [], ok: true }, why: 'Nothing to propagate.' },
    { name: 'a service mints its own id', kind: 'failure', input: { hops: [hop('gateway', null, 'abc'), hop('orders', 0, 'abc'), hop('inventory', 1, 'xyz')] }, expected: { rootId: 'abc', missing: [], mismatched: ['inventory'], ok: false }, why: 'Searching for abc never finds inventory’s logs.' },
  ],
  invalid: [{ name: 'entry hop without an id', input: { hops: [hop('gateway', null, null)] }, error: 'must carry', why: 'Nothing to propagate.' }],
  failureScenarios: ['Queues and thread pools lose the id unless it is copied into message headers (example).', 'Libraries that create a new id per call split traces (the failure case).'],
  alternatives: [
    { name: 'Full distributed tracing', tradeoff: 'Timing and causality too; more instrumentation.' },
    { name: 'Search by user/order id', tradeoff: 'No propagation needed; ambiguous across requests.' },
  ],
  complexity: { time: 'O(hops)', space: 'O(hops)', note: '' },
  mistakes: ['Comparing with the caller’s id instead of the entry id (hides chains of bad ids).', 'Allowing several entry points.', 'Ignoring async hops.'],
  hints: ['Which hop created the id?', 'Which hops logged something else?', 'Which logged nothing?'],
  practice: ['Add a hop via a message queue and decide where the id travels.', 'Report the first hop on each broken path only.'],
  assessment: [
    { competency: 'diagnostic', prompt: 'Logs for a request id stop after the API service, though the database was called. Likely cause?', answer: 'The database client or the next hop does not forward the correlation id.', why: 'Propagation gap.' },
    { competency: 'predictive', prompt: 'Entry id "k"; hops k, k, "", m. ok?', options: ['false', 'true'], answer: 0, why: 'One missing, one mismatched.' },
  ],
};
