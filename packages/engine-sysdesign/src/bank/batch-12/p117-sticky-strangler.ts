import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface StranglerInput {
  /** Route prefix → percent of users sent to the new service. */
  readonly routes: Readonly<Record<string, number>>;
  readonly requests: ReadonlyArray<{ readonly user: string; readonly path: string }>;
}

const fnv1a = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
};

export function solve(input: StranglerInput, rec: Recorder): ReadonlyArray<string> {
  for (const [r, pct] of Object.entries(input.routes)) if (!(pct >= 0 && pct <= 100)) throw new Error(`Rollout for ${r} must be 0–100`);
  const matches = (path: string, prefix: string): boolean => path.startsWith(prefix) && [undefined, '/', '?'].includes(path[prefix.length]);
  return input.requests.map(({ user, path }) => {
    const prefix = Object.keys(input.routes).filter((p) => matches(path, p)).sort((a, b) => b.length - a.length)[0];
    const pct = prefix === undefined ? 0 : (input.routes[prefix] ?? 0);
    const bucket = fnv1a(user) % 100;
    const out = `${bucket < pct ? 'new' : 'legacy'} (bucket ${String(bucket)})`;
    rec.step(`${user} ${path}: route ${prefix ?? 'none'} at ${String(pct)}% → ${out}`, { bucket, pct });
    return out;
  });
}

const routes = { '/orders': 50, '/orders/export': 0, '/search': 100 };
const requests = [
  { user: 'u5', path: '/orders/123' },
  { user: 'u3', path: '/orders/9' },
  { user: 'u7', path: '/orders' },
  { user: 'u5', path: '/orders/export/csv' },
  { user: 'u4', path: '/search?q=x' },
  { user: 'u6', path: '/profile' },
];

export const p117: BankProblem<StranglerInput, ReadonlyArray<string>> = {
  id: 'sd-117',
  source: { number: 117, title: 'Route a Sticky Strangler Rollout', section: 'Microservices', topics: ['Strangler Fig Pattern', 'Microservices', 'Hashing', 'Routing'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(117, 'Route a Sticky Strangler Rollout', 'Microservices'),
  statement:
    'A monolith is being replaced route by route. Each route prefix has a rollout percentage. For a request, pick the longest prefix that matches the path at a segment boundary (end, "/" or "?"); no match means 0%. The user’s bucket is FNV-1a-32(user id) mod 100; the request goes to "new" if bucket < percent, otherwise "legacy". Return "new|legacy (bucket b)" per request.',
  scenario: 'An old order system is strangled one endpoint at a time. The same customer must always land on the same side, or their cart flips between two systems mid-checkout.',
  requirements: ['Sticky per user.', 'Longest prefix wins.', 'Segment-boundary matching.'],
  constraints: ['Percentages 0–100.'],
  input: '{ routes, requests }',
  output: 'string[]',
  concepts: ['strangler fig migration', 'sticky percentage rollout', 'longest-prefix routing', 'hash bucketing'],
  prerequisites: ['Problem 128 (sticky feature-flag buckets)'],
  intuition: 'Hashing the user id gives everyone a fixed seat number from 0 to 99. Raising the percentage lets more seats through without ever moving anyone back.',
  algorithm: ['Find the longest matching prefix.', 'Hash the user to a bucket.', 'Compare with the route’s percent.'],
  pseudocode: ['prefix = longest p with path starts at a boundary', 'bucket = fnv1a(user) % 100', 'new if bucket < pct[prefix]'],
  solve,
  code: [
    { src: "const matches = (path: string, prefix: string): boolean => path.startsWith(prefix) && [undefined, '/', '?'].includes(path[prefix.length]);", what: 'Boundary-aware match.', why: '"/orders" must not capture "/ordersummary".', how: 'Next character ends a segment.' },
    { src: 'const prefix = Object.keys(input.routes).filter((p) => matches(path, p)).sort((a, b) => b.length - a.length)[0];', what: 'Longest prefix.', why: 'A more specific route can hold back an unmigrated sub-path.', how: 'Sort matches by length.' },
    { src: 'const bucket = fnv1a(user) % 100;', what: 'Sticky bucket.', why: 'Same user, same side, every time.', how: 'Hash of the user id.' },
    { src: "const out = `${bucket < pct ? 'new' : 'legacy'} (bucket ${String(bucket)})`;", what: 'The decision.', why: 'Buckets below the percentage form the rollout group.', how: 'Monotonic as pct grows.', alternative: 'Including the route in the hash gives independent cohorts per route.' },
  ],
  sample: { routes, requests },
  cases: [
    { name: 'mixed routes', kind: 'example', input: { routes, requests }, expected: ['new (bucket 11)', 'legacy (bucket 73)', 'new (bucket 49)', 'legacy (bucket 11)', 'new (bucket 92)', 'legacy (bucket 30)'], why: 'Export is pinned to legacy; /profile has no route.' },
    { name: 'nothing migrated', kind: 'edge', input: { routes: {}, requests: [{ user: 'u5', path: '/orders' }] }, expected: ['legacy (bucket 11)'], why: 'No routes.' },
    { name: 'forgot to pin an unmigrated sub-route', kind: 'failure', input: { routes: { '/orders': 50 }, requests: [{ user: 'u5', path: '/orders/export/csv' }] }, expected: ['new (bucket 11)'], why: 'The new service has no export endpoint yet, so this user gets a 404.' },
  ],
  invalid: [{ name: 'percentage above 100', input: { routes: { '/a': 120 }, requests: [] }, error: '0–100', why: 'Out of range.' }],
  failureScenarios: ['A parent route sends unmigrated sub-paths to the new service (the failure case).', 'Random (non-sticky) routing flips users between systems.'],
  alternatives: [
    { name: 'Route by header / cookie set at login', tradeoff: 'Explicit; needs session plumbing.' },
    { name: 'Big-bang cutover', tradeoff: 'Simple; all risk at once.' },
  ],
  complexity: { time: 'O(routes) per request', space: 'O(1)', note: 'A trie makes prefix lookup O(path length).' },
  mistakes: ['Shortest-prefix matching.', 'Random per-request routing.', 'Plain startsWith without boundaries.'],
  hints: ['Which prefixes match?', 'Which is longest?', 'Where does this user’s hash land?'],
  practice: ['Raise /orders to 75% and check no user moves back.', 'Add a kill switch that forces legacy.'],
  assessment: [
    { competency: 'predictive', prompt: 'Does "/orders" match "/orders-v2"?', options: ['no', 'yes'], answer: 0, why: '"-" is not a segment boundary.' },
    { competency: 'conceptual', prompt: 'Why hash the user instead of choosing randomly per request?', answer: 'So a user consistently hits one system, keeping sessions and state coherent during migration.', why: 'Stickiness.' },
  ],
};
