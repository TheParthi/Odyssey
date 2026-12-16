import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ProxyRoute {
  /** Exact host, or '*' for any host. */
  readonly host: string;
  /** Path prefix, matched on whole segments. */
  readonly prefix: string;
  readonly upstream: string;
}

export interface ProxyInput {
  readonly routes: ReadonlyArray<ProxyRoute>;
  readonly request: { readonly host: string; readonly path: string };
}

export interface ProxyOutput {
  readonly upstream: string | null;
  readonly route: number | null;
}

function prefixMatches(prefix: string, path: string): boolean {
  if (prefix === '/') return true;
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function solve(input: ProxyInput, rec: Recorder): ProxyOutput {
  for (const r of input.routes) if (!r.prefix.startsWith('/') || (r.prefix.length > 1 && r.prefix.endsWith('/'))) throw new Error(`Bad prefix ${r.prefix}: must start with / and not end with / (except "/")`);
  const exact = input.routes.some((r) => r.host === input.request.host);
  rec.step(exact ? `Host ${input.request.host} has its own routes: only those are considered` : `No routes for host ${input.request.host}: using the '*' routes`, { exact });
  let best: number | null = null;
  input.routes.forEach((r, i) => {
    const hostOk = exact ? r.host === input.request.host : r.host === '*';
    if (!hostOk || !prefixMatches(r.prefix, input.request.path)) return;
    const cur = best === null ? undefined : input.routes[best];
    if (cur === undefined || r.prefix.length > cur.prefix.length) best = i;
    rec.step(`route ${String(i)} (${r.host} ${r.prefix}) matches; best is now route ${String(best)}`, { best });
  });
  const chosen = best === null ? undefined : input.routes[best];
  return { upstream: chosen?.upstream ?? null, route: best };
}

const routes: ProxyRoute[] = [
  { host: '*', prefix: '/', upstream: 'web' },
  { host: '*', prefix: '/api', upstream: 'api' },
  { host: '*', prefix: '/api/v2', upstream: 'api-v2' },
  { host: 'admin.example.com', prefix: '/', upstream: 'admin' },
];

export const p015: BankProblem<ProxyInput, ProxyOutput> = {
  id: 'sd-015',
  source: { number: 15, title: 'Match Reverse-Proxy Routes', section: 'Caching', topics: ['Reverse Proxy', 'Routing', 'String Matching'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(15, 'Match Reverse-Proxy Routes', 'Caching'),
  statement:
    'A reverse proxy picks an upstream for each request. If any route names the request’s host exactly, only those routes are considered; otherwise only the "*" routes. Among them, the longest path prefix that matches on whole segments wins ("/api" matches "/api" and "/api/x", not "/apix"); on equal length the earlier route wins. ' +
    'Return the upstream and route index, or nulls if nothing matches.',
  scenario: 'One public IP serves the website, the API (two versions) and an admin panel on its own hostname. The proxy must send each request to the right backend.',
  requirements: ['Host first, then longest prefix.', 'Segment-boundary matching.', 'Validate prefixes.'],
  constraints: ['No regular expressions or path rewriting.'],
  input: '{ routes: [{ host, prefix, upstream }], request: { host, path } }',
  output: '{ upstream | null, route | null }',
  concepts: ['reverse proxies', 'virtual hosts', 'longest-prefix matching', 'segment boundaries'],
  prerequisites: ['Problem 23 (gateway route templates)'],
  intuition: 'Pick the most specific rule: the exact host beats a wildcard, and a longer prefix beats a shorter one.',
  algorithm: ['Choose the host group.', 'Keep routes whose prefix matches on segments.', 'Take the longest; earlier on ties.'],
  pseudocode: ['group = routes with host == req.host, else routes with host == *', 'best = argmax(len(prefix)) over matches, first on ties'],
  solve,
  code: [
    { src: 'return path === prefix || path.startsWith(`${prefix}/`);', what: 'Segment-boundary prefix test.', why: 'Plain startsWith would send "/apix" to the API.', how: 'Exact match or prefix followed by "/".' },
    { src: 'const exact = input.routes.some((r) => r.host === input.request.host);', what: 'Picks the host group.', why: 'A dedicated hostname should never fall into generic routes.', how: 'Any exact host route switches groups.', alternative: 'Some proxies merge both groups and score host and path together.' },
    { src: 'if (cur === undefined || r.prefix.length > cur.prefix.length) best = i;', what: 'Longest prefix wins.', why: 'More specific rules override general ones.', how: 'Strict ">" keeps the earlier route on ties.' },
    { src: 'return { upstream: chosen?.upstream ?? null, route: best };', what: 'The decision.', why: 'null means the proxy answers 404 itself.', how: 'Upstream of the best route.' },
  ],
  sample: { routes, request: { host: 'shop.example.com', path: '/api/v2/orders' } },
  cases: [
    { name: 'most specific API route', kind: 'example', input: { routes, request: { host: 'shop.example.com', path: '/api/v2/orders' } }, expected: { upstream: 'api-v2', route: 2 }, why: '/api/v2 is longer than /api and /.' },
    { name: 'not a segment match', kind: 'edge', input: { routes, request: { host: 'shop.example.com', path: '/apix' } }, expected: { upstream: 'web', route: 0 }, why: '/api does not match /apix.' },
    { name: 'admin host shadows the API', kind: 'failure', input: { routes, request: { host: 'admin.example.com', path: '/api/users' } }, expected: { upstream: 'admin', route: 3 }, why: 'The admin host has its own catch-all, so its /api calls never reach the API service — a common misconfiguration.' },
  ],
  invalid: [{ name: 'prefix without a slash', input: { routes: [{ host: '*', prefix: 'api', upstream: 'x' }], request: { host: 'h', path: '/' } }, error: 'Bad prefix', why: 'Ambiguous rule.' }],
  failureScenarios: ['A host catch-all shadows shared routes (the failure case).', 'Missing segment checks route /apix to the API.'],
  alternatives: [
    { name: 'Regex routes', tradeoff: 'Flexible; order-dependent and slower.' },
    { name: 'Trie of segments', tradeoff: 'Fast with many routes; same semantics.' },
  ],
  complexity: { time: 'O(routes × path length)', space: 'O(1)', note: '' },
  mistakes: ['Character prefixes instead of segments.', 'First match instead of longest.', 'Mixing host groups.'],
  hints: ['Which routes apply to this host?', 'Which prefixes match on whole segments?', 'Which is longest?'],
  practice: ['Add strip-prefix rewriting for /api/v2.', 'Add a route for host admin.example.com prefix /api.'],
  assessment: [
    { competency: 'predictive', prompt: 'Routes "/" and "/img". Path "/images/a.png"?', options: ['/', '/img'], answer: 0, why: '/img is not a segment prefix of /images.' },
    { competency: 'conceptual', prompt: 'Why prefer the longest matching prefix?', answer: 'It is the most specific rule, so special cases can override a general catch-all.', why: 'Specificity.' },
  ],
};
