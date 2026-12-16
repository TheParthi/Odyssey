import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CachePolicyInput {
  /** The response's Cache-Control header, e.g. "public, max-age=60, s-maxage=300". */
  readonly cacheControl: string;
  /** Whether the request carried an Authorization header. */
  readonly requestHasAuthorization: boolean;
  /** How old the stored response is now, in seconds. */
  readonly ageSeconds: number;
}

export interface CachePolicyDecision {
  readonly storable: boolean;
  /** Seconds the shared cache may serve it without asking the origin. */
  readonly freshnessLifetime: number;
  /** True when the cache may answer from storage right now, without revalidating. */
  readonly servableNow: boolean;
  readonly reason: string;
}

/** Splits "a, b=1, c=\"x\"" into a map of lower-cased directive → value (or true). */
export function parseDirectives(header: string): Map<string, string | true> {
  const out = new Map<string, string | true>();
  for (const part of header.split(',')) {
    const [rawName, ...rest] = part.split('=');
    const name = (rawName ?? '').trim().toLowerCase();
    if (name === '') continue;
    out.set(name, rest.length === 0 ? true : rest.join('=').trim().replace(/^"|"$/g, ''));
  }
  return out;
}

const seconds = (v: string | true | undefined): number | null => {
  if (v === undefined || v === true || !/^\d+$/.test(v)) return null;
  return Number(v);
};

export function solve(input: CachePolicyInput, rec: Recorder): CachePolicyDecision {
  if (!(input.ageSeconds >= 0)) throw new Error('ageSeconds must not be negative');
  const d = parseDirectives(input.cacheControl);
  rec.step(`Directives: ${[...d.entries()].map(([k, v]) => (v === true ? k : `${k}=${v}`)).join(', ') || '(none)'}`, { directives: Object.fromEntries(d) });
  const no = (reason: string): CachePolicyDecision => { rec.step(`Not stored: ${reason}`, { storable: false }); return { storable: false, freshnessLifetime: 0, servableNow: false, reason }; };
  if (d.has('no-store')) return no('no-store forbids any cache from keeping it');
  if (d.has('private')) return no('private: only the user’s own browser may keep it, never a shared cache');
  const sMaxAge = seconds(d.get('s-maxage'));
  const maxAge = seconds(d.get('max-age'));
  if (input.requestHasAuthorization && !d.has('public') && sMaxAge === null && !d.has('must-revalidate')) {
    return no('the request was authorised and the response does not say a shared cache may keep it');
  }
  const freshnessLifetime = d.has('no-cache') ? 0 : (sMaxAge ?? maxAge ?? 0);
  rec.step(`Freshness lifetime ${String(freshnessLifetime)} s (${d.has('no-cache') ? 'no-cache: always revalidate' : sMaxAge !== null ? 's-maxage wins in a shared cache' : maxAge !== null ? 'from max-age' : 'no explicit lifetime: treated as 0'})`, { freshnessLifetime });
  const servableNow = input.ageSeconds < freshnessLifetime;
  rec.step(`Age ${String(input.ageSeconds)} s ${servableNow ? '<' : '≥'} ${String(freshnessLifetime)} s: ${servableNow ? 'serve from cache' : 'revalidate with the origin first'}`, { servableNow });
  return { storable: true, freshnessLifetime, servableNow, reason: servableNow ? 'fresh' : 'stale: revalidate' };
}

const ask = (cacheControl: string, ageSeconds = 0, requestHasAuthorization = false): CachePolicyInput => ({ cacheControl, requestHasAuthorization, ageSeconds });

export const p013: BankProblem<CachePolicyInput, CachePolicyDecision> = {
  id: 'sd-013',
  source: { number: 13, title: 'Evaluate Shared HTTP Cache Policy', section: 'Caching', topics: ['HTTP Caching', 'CDN', 'Reverse Proxy'], difficulty: 'Medium', access: 'free' },
  credit: credit(13, 'Evaluate Shared HTTP Cache Policy', 'Caching'),
  statement:
    'Decide what a shared cache (a CDN or reverse proxy, serving many users) may do with a response, from its Cache-Control header, whether the request carried Authorization, and the stored copy’s age. ' +
    'Return whether it may be stored, its freshness lifetime, and whether it can be served now without asking the origin. Use this subset of the HTTP caching rules: no-store and private forbid storing; ' +
    'an authorised request may be stored only with public, s-maxage or must-revalidate; s-maxage beats max-age; no-cache means lifetime 0; no lifetime means 0.',
  scenario: 'After putting a CDN in front of an API, one user saw another user’s account page. The team audits every endpoint’s headers to see what the CDN is allowed to keep.',
  requirements: ['Directive names are case-insensitive; values may be quoted.', 'Apply the rules in the order stated.', 'Fresh means age < lifetime.'],
  constraints: ['A deliberate subset: heuristic freshness, Vary, Expires and stale-while-revalidate are left out and named as extensions.'],
  input: '{ cacheControl, requestHasAuthorization, ageSeconds }',
  output: '{ storable, freshnessLifetime, servableNow, reason }',
  concepts: ['shared vs private caches', 'Cache-Control directives', 'freshness and revalidation', 'caching authorised responses'],
  prerequisites: ['Problem 12 (TTL cache)'],
  intuition: 'A shared cache answers many people. Anything personal must never be stored there, and anything stored is trusted only for as long as the origin said.',
  algorithm: ['Parse the directives.', 'Refuse storage for no-store or private.', 'Refuse authorised responses without an explicit shared-cache permission.', 'Lifetime: 0 for no-cache, else s-maxage, else max-age, else 0.', 'Servable now if age < lifetime.'],
  pseudocode: ['d = parse(header)', 'if no-store or private: not stored', 'if auth and not (public or s-maxage or must-revalidate): not stored', 'life = no-cache ? 0 : s-maxage ?? max-age ?? 0', 'return stored, life, age < life'],
  solve,
  code: [
    { src: "const name = (rawName ?? '').trim().toLowerCase();", what: 'Normalises a directive name.', why: 'Header directives are case-insensitive; "Max-Age" must equal "max-age".', how: 'Trims spaces around commas and lower-cases.' },
    { src: "if (d.has('private')) return no(", what: 'Keeps personal responses out of shared caches.', why: 'This is the rule whose absence leaks one user’s page to another.', how: 'Checked before any lifetime is computed.' },
    { src: "if (input.requestHasAuthorization && !d.has('public') && sMaxAge === null && !d.has('must-revalidate')) {", what: 'Protects authorised responses by default.', why: 'A response to a logged-in request is presumed personal unless the origin says otherwise.', how: 'Only the three explicit permissions lift the ban.', alternative: 'Strip Authorization at the edge and cache by a user key — works, but moves the privacy risk into your key design.' },
    { src: "const freshnessLifetime = d.has('no-cache') ? 0 : (sMaxAge ?? maxAge ?? 0);", what: 'Chooses the lifetime.', why: 's-maxage lets the origin give shared caches a different (often longer) lifetime than browsers.', how: '`??` takes the first present value; no-cache forces revalidation every time.', alternative: 'Real caches may guess a lifetime from Last-Modified (heuristic freshness); left out here for predictability.' },
    { src: 'const servableNow = input.ageSeconds < freshnessLifetime;', what: 'Fresh or stale.', why: 'A stale copy may still be used after a cheap revalidation (304 Not Modified).', how: 'Strictly less: at exactly the lifetime it is stale.' },
  ],
  sample: ask('public, max-age=60, s-maxage=300', 120),
  cases: [
    { name: 's-maxage beats max-age at the CDN', kind: 'example', input: ask('public, max-age=60, s-maxage=300', 120), expected: { storable: true, freshnessLifetime: 300, servableNow: true, reason: 'fresh' }, why: 'Browsers would treat it as stale at 60 s; the CDN keeps serving for 300 s.' },
    { name: 'private account page', kind: 'example', input: ask('private, max-age=600', 0, true), expected: { storable: false, freshnessLifetime: 0, servableNow: false, reason: 'private: only the user’s own browser may keep it, never a shared cache' }, why: 'The leak in the scenario.' },
    { name: 'no-cache is storable but always revalidated', kind: 'edge', input: ask('No-Cache, Max-Age=600', 1), expected: { storable: true, freshnessLifetime: 0, servableNow: false, reason: 'stale: revalidate' }, why: 'no-cache does not mean "do not store"; names are case-insensitive.' },
    { name: 'exactly at the lifetime', kind: 'edge', input: ask('max-age="60"', 60), expected: { storable: true, freshnessLifetime: 60, servableNow: false, reason: 'stale: revalidate' }, why: 'Quoted value parsed; stale at age = lifetime.' },
    { name: 'authorised response without permission', kind: 'failure', input: ask('max-age=60', 0, true), expected: { storable: false, freshnessLifetime: 0, servableNow: false, reason: 'the request was authorised and the response does not say a shared cache may keep it' }, why: 'Missing headers default to safe.' },
    { name: 'no-store wins over everything', kind: 'failure', input: ask('public, s-maxage=900, no-store'), expected: { storable: false, freshnessLifetime: 0, servableNow: false, reason: 'no-store forbids any cache from keeping it' }, why: 'Conflicting directives resolve to the safest.' },
  ],
  invalid: [{ name: 'negative age', input: ask('max-age=1', -1), error: 'must not be negative', why: 'Age cannot be negative.' }],
  failureScenarios: ['A missing "private" on a personalised page leaks data across users through the CDN.', 'A very long s-maxage with no purge path keeps a broken response at the edge long after the fix ships.'],
  alternatives: [
    { name: 'Cache by URL plus a Vary header', tradeoff: 'Lets one URL hold variants (language, encoding); each Vary value splits the cache and lowers hit rate.' },
    { name: 'Explicit purge / surrogate keys', tradeoff: 'Allows long lifetimes with instant invalidation; needs CDN support and discipline.' },
  ],
  complexity: { time: 'O(h) for header length h', space: 'O(directives)', note: 'One parse.' },
  mistakes: ['Reading no-cache as "do not store".', 'Using max-age for a shared cache when s-maxage is present.', 'Caching authorised responses by default.'],
  hints: ['Which directives forbid storing outright?', 'Is the cache shared? Then personal data is off limits.', 'Which lifetime directive is meant for shared caches?'],
  practice: ['Add stale-while-revalidate=N: when may a stale response still be served?', 'Add a Vary: Accept-Language header: what becomes part of the cache key?'],
  assessment: [
    { competency: 'predictive', prompt: '"public, max-age=30" at age 45 in a CDN. Serve without revalidating?', options: ['Yes', 'No'], answer: 1, why: 'Lifetime 30 s; age 45 is stale.' },
    { competency: 'diagnostic', prompt: 'Users see each other’s carts behind the CDN. Which header is the first suspect?', answer: 'Cache-Control on the cart response: it lacks private (or no-store), so the shared cache stores and serves it to everyone.', why: 'Maps a symptom to a directive.' },
  ],
};
