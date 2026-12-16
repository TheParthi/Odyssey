import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RouteInput {
  /** CIDR routes, e.g. { prefix: "10.1.0.0/16", nextHop: "core-b" }. */
  readonly routes: ReadonlyArray<{ readonly prefix: string; readonly nextHop: string }>;
  readonly addresses: ReadonlyArray<string>;
}

/** One answer per address: the chosen route and next hop, or null when nothing matches. */
export type RouteOutput = ReadonlyArray<{ readonly address: string; readonly route: string | null; readonly nextHop: string | null }>;

/** Dotted IPv4 → unsigned 32-bit number. */
export function toNumber(ip: string): number {
  const parts = ip.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) throw new Error(`Not an IPv4 address: ${ip}`);
  return parts.reduce((n, p) => n * 256 + Number(p), 0);
}

const maskOf = (len: number): number => (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0);

export function solve(input: RouteInput, rec: Recorder): RouteOutput {
  const table = input.routes.map((r) => {
    const [ip, lenText] = r.prefix.split('/');
    const len = Number(lenText);
    if (lenText === undefined || !Number.isInteger(len) || len < 0 || len > 32) throw new Error(`Bad prefix length in ${r.prefix}`);
    const network = toNumber(ip ?? '');
    if (((network & maskOf(len)) >>> 0) !== network) throw new Error(`${r.prefix} has host bits set; the network is ${r.prefix.split('/')[0] ?? ''} masked to /${String(len)}`);
    return { ...r, network, len, mask: maskOf(len) };
  });
  return input.addresses.map((address) => {
    const a = toNumber(address);
    let best: (typeof table)[number] | null = null;
    for (const r of table) {
      if (((a & r.mask) >>> 0) === r.network && (best === null || r.len > best.len)) best = r;
    }
    rec.step(`${address}: ${table.filter((r) => ((a & r.mask) >>> 0) === r.network).map((r) => r.prefix).join(', ') || 'no route'} match → ${best === null ? 'drop' : `${best.prefix} via ${best.nextHop}`}`, { address, chosen: best?.prefix ?? null });
    return { address, route: best?.prefix ?? null, nextHop: best?.nextHop ?? null };
  });
}

const routes = [
  { prefix: '0.0.0.0/0', nextHop: 'internet' },
  { prefix: '10.0.0.0/8', nextHop: 'core-a' },
  { prefix: '10.1.0.0/16', nextHop: 'core-b' },
  { prefix: '10.1.2.0/24', nextHop: 'rack-7' },
];

export const p014: BankProblem<RouteInput, RouteOutput> = {
  id: 'sd-014',
  source: { number: 14, title: 'Perform Longest-Prefix Route Lookup', section: 'Caching', topics: ['IP Addressing', 'Routing', 'Bit Manipulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(14, 'Perform Longest-Prefix Route Lookup', 'Caching'),
  statement:
    'A routing table holds IPv4 prefixes in CIDR form, each with a next hop. For each address, choose the matching prefix with the longest length (the most specific) and return its next hop, or null if none matches. ' +
    'Refuse malformed addresses, lengths outside 0–32, and prefixes with bits set beyond their length.',
  scenario: 'A data-centre network has a default route to the internet, a route for the whole 10/8 block, and more specific routes for one region and one rack. A packet for a rack must take the rack route, not the broader ones.',
  requirements: ['Match when the address’s first len bits equal the prefix’s.', 'Longest match wins; /0 matches everything.', 'Return answers in input order.'],
  constraints: ['IPv4 only.', 'At most a few hundred routes in this exercise.'],
  input: '{ routes: [{ prefix: "a.b.c.d/len", nextHop }], addresses: string[] }',
  output: '[{ address, route | null, nextHop | null }]',
  concepts: ['CIDR notation', 'subnet masks', 'longest-prefix match', 'default routes'],
  prerequisites: ['Binary numbers', 'Bitwise AND'],
  intuition: 'Every matching route is a correct direction, but the most specific one knows the most about where the address actually lives.',
  algorithm: ['Convert each prefix to a 32-bit network and mask; check no host bits are set.', 'For each address, AND it with each mask and compare to the network.', 'Keep the matching route with the largest length.'],
  pseudocode: ['for addr in addresses:', '  best = none', '  for r in routes:', '    if addr & r.mask == r.network and r.len > best.len: best = r', '  emit best'],
  solve,
  code: [
    { src: 'return parts.reduce((n, p) => n * 256 + Number(p), 0);', what: 'Turns a dotted address into one number.', why: 'Prefix matching is bit arithmetic on 32-bit values.', how: 'Multiplies rather than shifts, so the result stays positive above 2^31.' },
    { src: 'const maskOf = (len: number): number => (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0);', what: 'Builds a mask of len leading ones.', why: 'ANDing with it keeps just the network part of an address.', how: 'Shifts all-ones left; `>>> 0` makes it unsigned. /0 is special-cased because JavaScript shifts by 32 as by 0.' },
    { src: 'if (((network & maskOf(len)) >>> 0) !== network)', what: 'Rejects prefixes like 10.1.2.3/16.', why: 'Host bits in a prefix are almost always a typo and make matching ambiguous to readers.', how: 'Masking must not change a correct network address.', alternative: 'Silently mask them off (what some routers do) — forgiving but hides mistakes.' },
    { src: 'if (((a & r.mask) >>> 0) === r.network && (best === null || r.len > best.len)) best = r;', what: 'Matches and keeps the longest.', why: 'Specific routes must override broad ones.', how: 'A linear scan; strict ">" keeps the first of two equal-length matches.', alternative: 'A binary trie (or a compressed Patricia trie) finds the answer in at most 32 steps, independent of table size — what real routers use.' },
  ],
  sample: { routes, addresses: ['10.1.2.9', '10.1.9.9', '10.200.0.1', '8.8.8.8'] },
  cases: [
    { name: 'four levels of specificity', kind: 'example', input: { routes, addresses: ['10.1.2.9', '10.1.9.9', '10.200.0.1', '8.8.8.8'] }, expected: [{ address: '10.1.2.9', route: '10.1.2.0/24', nextHop: 'rack-7' }, { address: '10.1.9.9', route: '10.1.0.0/16', nextHop: 'core-b' }, { address: '10.200.0.1', route: '10.0.0.0/8', nextHop: 'core-a' }, { address: '8.8.8.8', route: '0.0.0.0/0', nextHop: 'internet' }], why: 'Each address takes its most specific route.' },
    { name: 'a /32 host route and the top of the range', kind: 'edge', input: { routes: [{ prefix: '255.255.255.255/32', nextHop: 'bcast' }, { prefix: '128.0.0.0/1', nextHop: 'upper' }], addresses: ['255.255.255.255', '200.1.1.1'] }, expected: [{ address: '255.255.255.255', route: '255.255.255.255/32', nextHop: 'bcast' }, { address: '200.1.1.1', route: '128.0.0.0/1', nextHop: 'upper' }], why: 'Checks unsigned arithmetic at the top of the address space.' },
    { name: 'no default route: drop', kind: 'failure', input: { routes: routes.slice(1), addresses: ['192.0.2.1'] }, expected: [{ address: '192.0.2.1', route: null, nextHop: null }], why: 'Without 0/0 an unknown destination is unreachable.' },
  ],
  invalid: [
    { name: 'host bits set', input: { routes: [{ prefix: '10.1.2.3/16', nextHop: 'x' }], addresses: [] }, error: 'host bits set', why: 'A likely typo.' },
    { name: 'bad address', input: { routes, addresses: ['10.1.2'] }, error: 'Not an IPv4 address', why: 'Three octets.' },
    { name: 'length 33', input: { routes: [{ prefix: '10.0.0.0/33', nextHop: 'x' }], addresses: [] }, error: 'Bad prefix length', why: 'IPv4 has 32 bits.' },
  ],
  failureScenarios: ['A wrongly announced more-specific prefix attracts traffic away from the right path (the mechanism behind many BGP hijacks and leaks).', 'Removing a specific route silently sends its traffic to a broader one that may not reach the destination.'],
  alternatives: [
    { name: 'Binary trie', tradeoff: 'O(32) lookups whatever the table size; more memory and more code.' },
    { name: 'Hash table per prefix length', tradeoff: 'Up to 33 exact lookups, longest first; simple and fast for small numbers of lengths.' },
    { name: 'TCAM hardware', tradeoff: 'Every route compared in parallel in one cycle; expensive and power-hungry, used in fast routers.' },
  ],
  complexity: { time: 'O(r) per address here; O(32) with a trie', space: 'O(r)', note: 'r routes.' },
  mistakes: ['Choosing the first match instead of the longest.', 'Signed 32-bit overflow for addresses above 128.0.0.0.', 'Shifting by 32 to build the /0 mask.'],
  hints: ['Write the address and each prefix in binary.', 'A prefix matches when the first len bits agree.', 'Among the matches, which knows the most?'],
  practice: ['Build a binary trie for the sample table and look up 10.1.2.9 by hand.', 'Add IPv6 support: what changes in the arithmetic?'],
  assessment: [
    { competency: 'predictive', prompt: 'Routes 10.0.0.0/8 and 10.1.0.0/16. Address 10.2.3.4 uses?', options: ['10.0.0.0/8', '10.1.0.0/16', 'neither'], answer: 0, why: '10.2 is not inside 10.1/16.' },
    { competency: 'conceptual', prompt: 'Why does the longest prefix win?', answer: 'It is the most specific statement about where the address lives; broader routes are fallbacks.', why: 'The core rule.' },
  ],
};
