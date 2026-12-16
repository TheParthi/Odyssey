import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface GatewayInput {
  /** Templates use {name} for one path segment, e.g. "/users/{id}/orders". */
  readonly routes: ReadonlyArray<{ readonly method: string; readonly template: string }>;
  readonly request: { readonly method: string; readonly path: string };
}

export type GatewayOutput =
  | { readonly status: 200; readonly template: string; readonly params: Readonly<Record<string, string>> }
  | { readonly status: 404 }
  | { readonly status: 405; readonly allow: ReadonlyArray<string> };

const segments = (p: string): string[] => p.split('?')[0]?.split('/').filter((s) => s !== '') ?? [];

/** Literal segments must equal; {param} segments capture. Returns null when the shape differs. */
function match(template: string, path: string): { params: Record<string, string>; literals: number } | null {
  const t = segments(template);
  const p = segments(path);
  if (t.length !== p.length) return null;
  const params: Record<string, string> = {};
  let literals = 0;
  for (let i = 0; i < t.length; i++) {
    const ts = t[i] ?? '';
    const ps = p[i] ?? '';
    if (ts.startsWith('{') && ts.endsWith('}')) params[ts.slice(1, -1)] = decodeURIComponent(ps);
    else if (ts === ps) literals++;
    else return null;
  }
  return { params, literals };
}

export function solve(input: GatewayInput, rec: Recorder): GatewayOutput {
  const method = input.request.method.toUpperCase();
  const shapes = input.routes
    .map((r) => ({ r, m: match(r.template, input.request.path) }))
    .filter((x): x is { r: (typeof input.routes)[number]; m: NonNullable<ReturnType<typeof match>> } => x.m !== null);
  rec.step(`Templates matching the path ${input.request.path}: ${shapes.map((x) => `${x.r.method} ${x.r.template}`).join('; ') || 'none'}`, { candidates: shapes.length });
  if (shapes.length === 0) return { status: 404 };
  const sameMethod = shapes.filter((x) => x.r.method.toUpperCase() === method);
  if (sameMethod.length === 0) {
    const allow = [...new Set(shapes.map((x) => x.r.method.toUpperCase()))].sort();
    rec.step(`Path exists but not for ${method}: 405, Allow: ${allow.join(', ')}`, { allow });
    return { status: 405, allow };
  }
  sameMethod.sort((a, b) => b.m.literals - a.m.literals);
  const best = sameMethod[0];
  if (best === undefined) throw new Error('unreachable');
  const rival = sameMethod[1];
  if (rival !== undefined && rival.m.literals === best.m.literals) throw new Error(`Ambiguous routes: ${best.r.template} and ${rival.r.template}`);
  rec.step(`Chosen ${best.r.template} (${String(best.m.literals)} literal segments), params ${JSON.stringify(best.m.params)}`, { template: best.r.template, params: best.m.params });
  return { status: 200, template: best.r.template, params: best.m.params };
}

const routes = [
  { method: 'GET', template: '/users/{id}' },
  { method: 'GET', template: '/users/me' },
  { method: 'DELETE', template: '/users/{id}' },
  { method: 'GET', template: '/users/{id}/orders/{orderId}' },
];
const call = (method: string, path: string): GatewayInput => ({ routes, request: { method, path } });

export const p024: BankProblem<GatewayInput, GatewayOutput> = {
  id: 'sd-024',
  source: { number: 24, title: 'Route API Gateway Method Templates', section: 'API Fundamentals', topics: ['API Gateway', 'Routing', 'String Matching'], difficulty: 'Medium', access: 'free' },
  credit: credit(24, 'Route API Gateway Method Templates', 'API Fundamentals'),
  statement:
    'An API gateway has routes made of an HTTP method and a path template where {name} matches exactly one segment. For a request, find the templates whose shape matches the path; among those with the request’s method, ' +
    'choose the one with the most literal segments and return its template and captured parameters (200). If the path matches but no route has the method, answer 405 with the allowed methods; if nothing matches, 404. Two equally specific matches are a configuration error.',
  scenario: 'GET /users/me returns "user not found: me" because the gateway matched /users/{id} first. Specificity-based routing fixes it without depending on the order routes were registered.',
  requirements: ['Segment counts must match; query strings are ignored.', 'Literal beats parameter, decided by counting literals.', '405 lists methods sorted; method names are case-insensitive.', 'Percent-encoded parameter values are decoded.'],
  constraints: ['No wildcards spanning several segments in this exercise.'],
  input: '{ routes: [{ method, template }], request: { method, path } }',
  output: '200 { template, params } | 404 | 405 { allow }',
  concepts: ['path templates', 'route specificity', '404 vs 405', 'API gateway routing'],
  prerequisites: ['String splitting'],
  intuition: 'Several templates can describe the same path. The one that pins down more of it with fixed words is the one the author meant.',
  algorithm: ['Keep templates whose segments line up with the path.', 'None: 404.', 'Filter by method; none: 405 with the methods that did match.', 'Pick the most literal segments; a tie is an error.'],
  pseudocode: ['cands = [r for r in routes if shape(r) matches path]', 'if none: 404', 'same = [r in cands if r.method == m]', 'if none: 405(allow = methods(cands))', 'best = max(same, by literals); if tie: error'],
  solve,
  code: [
    { src: "if (ts.startsWith('{') && ts.endsWith('}')) params[ts.slice(1, -1)] = decodeURIComponent(ps);", what: 'Captures a parameter.', why: 'Handlers need the id from the path.', how: 'Strips the braces for the name; decodes %20 and the like.' },
    { src: 'else if (ts === ps) literals++;', what: 'Counts literal agreement.', why: 'Literal count is the specificity measure.', how: 'Case-sensitive, like most path routing.' },
    { src: 'if (sameMethod.length === 0) {', what: 'Distinguishes "wrong method" from "no such path".', why: 'HTTP says 405 (with Allow) when the resource exists but not for this method; it helps clients debug.', how: 'Uses the path-matching set computed first.' },
    { src: 'sameMethod.sort((a, b) => b.m.literals - a.m.literals);', what: 'Most specific first.', why: 'Makes /users/me win over /users/{id} regardless of registration order.', how: 'Descending by literal count.', alternative: 'First-registered wins (many frameworks) — simple, but order bugs like the scenario’s are easy to make.' },
    { src: 'throw new Error(`Ambiguous routes: ${best.r.template} and ${rival.r.template}`);', what: 'Refuses equal-specificity ties.', why: 'Two different handlers for one request is a configuration bug to surface, not to guess at.', how: 'Raised at request time here; a real gateway checks at load time.' },
  ],
  sample: call('GET', '/users/me'),
  cases: [
    { name: 'literal beats parameter', kind: 'example', input: call('GET', '/users/me'), expected: { status: 200, template: '/users/me', params: {} }, why: 'The scenario bug, fixed.' },
    { name: 'parameters captured and decoded', kind: 'example', input: call('get', '/users/a%20b/orders/77?x=1'), expected: { status: 200, template: '/users/{id}/orders/{orderId}', params: { id: 'a b', orderId: '77' } }, why: 'Lower-case method, encoding and query string.' },
    { name: 'wrong method', kind: 'failure', input: call('PUT', '/users/42'), expected: { status: 405, allow: ['DELETE', 'GET'] }, why: 'The path exists for GET and DELETE.' },
    { name: 'unknown path', kind: 'edge', input: call('GET', '/teams/1'), expected: { status: 404 }, why: 'No template has that shape.' },
  ],
  invalid: [{ name: 'two equally specific routes', input: { routes: [{ method: 'GET', template: '/a/{x}' }, { method: 'GET', template: '/a/{y}' }], request: { method: 'GET', path: '/a/1' } }, error: 'Ambiguous routes', why: 'Configuration error.' }],
  failureScenarios: ['A new broad route registered first silently captures traffic meant for a specific one in order-based routers.', 'Returning 404 for a wrong method sends client developers looking for a missing resource.'],
  alternatives: [
    { name: 'Radix tree router', tradeoff: 'Looks up in time proportional to path length with literal-first precedence built in; more complex to build.' },
    { name: 'Regular-expression routes', tradeoff: 'Very flexible; precedence and performance become hard to reason about.' },
  ],
  complexity: { time: 'O(R · S) for R routes and S segments', space: 'O(S)', note: 'A trie removes the R factor.' },
  mistakes: ['Returning 404 instead of 405.', 'Order-dependent matching.', 'Letting {id} match several segments.', 'Forgetting to strip the query string.'],
  hints: ['Split both into segments.', 'Which segments must be equal and which can be anything?', 'When two match, which says more?'],
  practice: ['Add a {path*} wildcard for the rest of the path and decide where it ranks.', 'Detect ambiguous routes when the table is loaded instead of per request.'],
  assessment: [
    { competency: 'predictive', prompt: 'Routes GET /a/{x}/c and GET /a/b/{y}. Request GET /a/b/c?', options: ['/a/{x}/c', '/a/b/{y}', 'Ambiguous', '404'], answer: 2, why: 'Both have two literals.' },
    { competency: 'conceptual', prompt: 'When is 405 the right answer rather than 404?', answer: 'When the path identifies an existing resource but this method is not supported on it; include an Allow header.', why: 'HTTP semantics.' },
  ],
};
