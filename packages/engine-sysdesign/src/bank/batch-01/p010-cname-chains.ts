import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type DnsRecord =
  | { readonly name: string; readonly type: 'CNAME'; readonly target: string }
  | { readonly name: string; readonly type: 'A'; readonly address: string };

export interface CnameInput {
  readonly records: ReadonlyArray<DnsRecord>;
  readonly query: string;
  /** Most aliases to follow before giving up. */
  readonly maxHops: number;
}

export interface Resolution {
  /** Every name visited, normalised, starting with the query. */
  readonly chain: ReadonlyArray<string>;
  readonly address: string | null;
  readonly error: 'loop' | 'missing' | 'too-many-hops' | null;
}

/** DNS names compare case-insensitively, and "example.com." equals "example.com". */
export const normalise = (name: string): string => name.trim().toLowerCase().replace(/\.$/, '');

export function solve(input: CnameInput, rec: Recorder): Resolution {
  if (!Number.isInteger(input.maxHops) || input.maxHops < 0) throw new Error('maxHops must be a whole number ≥ 0');
  const table = new Map<string, DnsRecord>();
  for (const r of input.records) {
    const key = normalise(r.name);
    if (table.has(key)) throw new Error(`${key} has more than one record; a CNAME must be the only record for its name`);
    table.set(key, r);
  }
  const chain: string[] = [];
  const seen = new Set<string>();
  let name = normalise(input.query);
  for (;;) {
    if (seen.has(name)) { rec.step(`${name} again — the aliases form a loop`, { chain: [...chain, name] }); return { chain: [...chain, name], address: null, error: 'loop' }; }
    seen.add(name);
    chain.push(name);
    const record = table.get(name);
    if (record === undefined) { rec.step(`${name} has no record`, { chain }); return { chain, address: null, error: 'missing' }; }
    if (record.type === 'A') { rec.step(`${name} is an A record: ${record.address}`, { chain, address: record.address }); return { chain, address: record.address, error: null }; }
    if (chain.length > input.maxHops) { rec.step(`Followed ${String(input.maxHops)} aliases without reaching an address — giving up`, { chain }); return { chain, address: null, error: 'too-many-hops' }; }
    rec.step(`${name} is an alias for ${normalise(record.target)}`, { chain, next: normalise(record.target) });
    name = normalise(record.target);
  }
}

const cname = (name: string, target: string): DnsRecord => ({ name, type: 'CNAME', target });
const a = (name: string, address: string): DnsRecord => ({ name, type: 'A', address });
const zone: ReadonlyArray<DnsRecord> = [cname('www.shop.test', 'shop.cdn.test.'), cname('shop.cdn.test', 'edge-7.cdn.test'), a('edge-7.cdn.test', '203.0.113.7')];

export const p010: BankProblem<CnameInput, Resolution> = {
  id: 'sd-010',
  source: { number: 10, title: 'Resolve DNS CNAME Chains', section: 'Networking', topics: ['DNS', 'Networking', 'Hash Map'], difficulty: 'Easy', access: 'free' },
  credit: credit(10, 'Resolve DNS CNAME Chains', 'Networking'),
  statement:
    'Given a set of DNS records — CNAME (an alias pointing to another name) or A (a name with an address) — resolve a query by following aliases until an address is found. ' +
    'Return the chain of names visited and the address, or say why resolution failed: a loop, a name with no record, or more aliases than allowed.',
  scenario: 'A shop’s www name points to a CDN name, which points to an edge server. After a migration some users get errors; the team needs to see the exact chain a resolver follows.',
  requirements: ['Names are case-insensitive and a trailing dot is ignored.', 'Stop at the first A record.', 'Detect loops, missing names and chains longer than maxHops aliases.', 'Refuse a name with two records.'],
  constraints: ['One record per name in this exercise.', 'maxHops counts aliases followed.'],
  input: '{ records: (CNAME | A)[], query, maxHops }',
  output: '{ chain: string[], address | null, error: loop | missing | too-many-hops | null }',
  concepts: ['CNAME vs A records', 'alias chains', 'loop detection', 'resolver limits'],
  prerequisites: ['Hash maps', 'Sets'],
  intuition: 'Follow pointers like a linked list, remembering every name you have visited; seeing one twice means a cycle.',
  algorithm: ['Index records by normalised name.', 'Starting at the query, repeatedly look up the current name.', 'A record: done. No record: missing. Seen before: loop. Too many aliases: stop.', 'Otherwise move to the CNAME target.'],
  pseudocode: ['name = norm(query); seen = {}', 'loop:', '  if name in seen: return loop', '  r = table[name]', '  if none: return missing', '  if A: return address', '  if hops exceeded: return too-many-hops', '  name = norm(r.target)'],
  solve,
  code: [
    { src: "export const normalise = (name: string): string => name.trim().toLowerCase().replace(/\\.$/, '');", what: 'Puts names in one canonical form.', why: 'DNS treats SHOP.test and shop.test. as the same name; without this a loop could be missed or a record not found.', how: 'Lower-cases and drops one trailing dot.' },
    { src: 'if (table.has(key)) throw new Error', what: 'Refuses two records for one name.', why: 'A CNAME must be the only record at its name; two would make resolution ambiguous.', how: 'Checked while building the table.' },
    { src: 'if (seen.has(name))', what: 'Loop detection.', why: 'a → b → a would otherwise spin until the hop limit hides the real cause.', how: 'A Set of visited names; reported before the lookup.', alternative: 'Rely on the hop limit alone (what many resolvers do) — simpler, but reports "too many hops" instead of "loop".' },
    { src: "if (record.type === 'A')", what: 'Stops at an address.', why: 'An A record ends the chain.', how: 'Returns the chain so far and the address.' },
    { src: 'if (chain.length > input.maxHops)', what: 'Enforces the alias limit.', why: 'Long chains cost a lookup each; resolvers cap them to bound work and abuse.', how: 'Checked before following another alias.' },
  ],
  sample: { records: zone, query: 'WWW.shop.test.', maxHops: 8 },
  cases: [
    { name: 'two aliases to an address', kind: 'example', input: { records: zone, query: 'www.shop.test', maxHops: 8 }, expected: { chain: ['www.shop.test', 'shop.cdn.test', 'edge-7.cdn.test'], address: '203.0.113.7', error: null }, why: 'The normal CDN case.' },
    { name: 'mixed case and a trailing dot', kind: 'edge', input: { records: zone, query: 'WWW.Shop.Test.', maxHops: 8 }, expected: { chain: ['www.shop.test', 'shop.cdn.test', 'edge-7.cdn.test'], address: '203.0.113.7', error: null }, why: 'Normalisation.' },
    { name: 'direct A record', kind: 'edge', input: { records: zone, query: 'edge-7.cdn.test', maxHops: 0 }, expected: { chain: ['edge-7.cdn.test'], address: '203.0.113.7', error: null }, why: 'No alias needed even with maxHops 0.' },
    { name: 'dangling alias after a migration', kind: 'failure', input: { records: [cname('www.shop.test', 'old-cdn.test')], query: 'www.shop.test', maxHops: 8 }, expected: { chain: ['www.shop.test', 'old-cdn.test'], address: null, error: 'missing' }, why: 'The target was deleted.' },
    { name: 'alias loop', kind: 'failure', input: { records: [cname('a.test', 'b.test'), cname('b.test', 'A.test')], query: 'a.test', maxHops: 8 }, expected: { chain: ['a.test', 'b.test', 'a.test'], address: null, error: 'loop' }, why: 'Found by the visited set, despite the case difference.' },
    { name: 'chain longer than allowed', kind: 'failure', input: { records: zone, query: 'www.shop.test', maxHops: 1 }, expected: { chain: ['www.shop.test', 'shop.cdn.test'], address: null, error: 'too-many-hops' }, why: 'One alias allowed; a second is needed.' },
  ],
  invalid: [
    { name: 'two records for one name', input: { records: [cname('x.test', 'y.test'), a('X.test', '192.0.2.1')], query: 'x.test', maxHops: 3 }, error: 'more than one record', why: 'CNAME exclusivity.' },
    { name: 'negative hop limit', input: { records: zone, query: 'x', maxHops: -1 }, error: 'maxHops', why: 'Meaningless.' },
  ],
  failureScenarios: ['Deleting a CDN hostname before updating the alias leaves a dangling CNAME: users get "no such name" while the origin is fine.', 'A loop between two teams’ aliases makes every lookup fail after the resolver’s limit.'],
  alternatives: [
    { name: 'ALIAS / flattening at the provider', tradeoff: 'Resolves the chain on the server and returns an address directly — fewer lookups, provider-specific.' },
    { name: 'A records everywhere', tradeoff: 'No chain to fail, but every IP change must be made in many places.' },
  ],
  complexity: { time: 'O(h) lookups for h hops', space: 'O(n + h)', note: 'Map lookups are O(1).' },
  mistakes: ['Case-sensitive comparison.', 'Detecting loops only by hop count.', 'Allowing a CNAME alongside other records.'],
  hints: ['Treat each CNAME as a pointer.', 'What tells you that you are going round in circles?', 'Normalise before comparing.'],
  practice: ['Add AAAA records and resolve for IPv6 instead.', 'Return the TTL of the chain (the smallest TTL along it).'],
  assessment: [
    { competency: 'predictive', prompt: 'a → b, b → c, c has no record. Result?', options: ['loop', 'missing', 'too-many-hops', 'address of b'], answer: 1, why: 'The chain ends at a name with no record.' },
    { competency: 'conceptual', prompt: 'Why compare names after lower-casing?', answer: 'DNS names are case-insensitive, so A.test and a.test are the same node; otherwise loops and lookups break.', why: 'Normalisation.' },
  ],
};
