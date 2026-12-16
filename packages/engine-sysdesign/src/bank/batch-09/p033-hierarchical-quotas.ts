import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface QuotaNode { readonly id: string; readonly parent: string | null; readonly limit: number }

export interface QuotaInput {
  /** Organisation → team → API key tree; each node has a limit for the current window. */
  readonly nodes: ReadonlyArray<QuotaNode>;
  /** API key ids, one per request, in order. */
  readonly requests: ReadonlyArray<string>;
}

export interface QuotaOutput {
  readonly results: ReadonlyArray<string>;
  readonly usage: ReadonlyArray<readonly [string, number]>;
}

export function solve(input: QuotaInput, rec: Recorder): QuotaOutput {
  const byId = new Map(input.nodes.map((n) => [n.id, n]));
  if (byId.size !== input.nodes.length) throw new Error('Node ids must be unique');
  const chainOf = (id: string): QuotaNode[] => {
    const chain: QuotaNode[] = [];
    let cur = byId.get(id);
    if (cur === undefined) throw new Error(`Unknown key ${id}`);
    while (cur !== undefined) {
      if (chain.includes(cur)) throw new Error('Quota tree has a cycle');
      chain.push(cur);
      if (cur.parent === null) break;
      const p = byId.get(cur.parent);
      if (p === undefined) throw new Error(`Unknown parent ${cur.parent}`);
      cur = p;
    }
    return chain;
  };
  const used = new Map(input.nodes.map((n) => [n.id, 0]));
  const results = input.requests.map((key) => {
    const chain = chainOf(key);
    const full = chain.find((n) => (used.get(n.id) ?? 0) >= n.limit);
    if (full !== undefined) {
      rec.step(`${key}: ${full.id} is at its limit ${String(full.limit)} → rejected, nothing consumed`, { key });
      return `rejected:${full.id}`;
    }
    for (const n of chain) used.set(n.id, (used.get(n.id) ?? 0) + 1);
    rec.step(`${key}: ok; ${chain.map((n) => `${n.id} ${String(used.get(n.id))}/${String(n.limit)}`).join(', ')}`, { key });
    return 'ok';
  });
  return { results, usage: [...used].sort(([a], [b]) => (a < b ? -1 : 1)) };
}

const nodes: QuotaNode[] = [
  { id: 'acme', parent: null, limit: 5 },
  { id: 'a', parent: 'acme', limit: 3 },
  { id: 'b', parent: 'acme', limit: 3 },
  { id: 'k1', parent: 'a', limit: 2 },
  { id: 'k2', parent: 'a', limit: 2 },
  { id: 'k3', parent: 'b', limit: 10 },
];

export const p033: BankProblem<QuotaInput, QuotaOutput> = {
  id: 'sd-033',
  source: { number: 33, title: 'Enforce Hierarchical API Quotas', section: 'Caching', topics: ['Rate Limiting', 'API Gateway', 'Quotas'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(33, 'Enforce Hierarchical API Quotas', 'Caching'),
  statement:
    'Quotas form a tree: organisation → team → API key, each with a request limit for the current window. A request on a key must fit every limit on its path to the root. Check from the key upwards; if any node is at its limit, reject naming the first such node and consume nothing; otherwise add 1 to every node on the path. ' +
    'Return the results and the final usage per node (sorted).',
  scenario: 'A SaaS API sells an organisation 5,000 calls an hour, which it splits between teams and keys. One team’s runaway script must not use up the whole organisation’s allowance — unless the team limits allow it.',
  requirements: ['All-or-nothing consumption.', 'Report the lowest full node.', 'Validate the tree.'],
  constraints: ['One window; no reset.'],
  input: '{ nodes: [{ id, parent, limit }], requests: keyId[] }',
  output: '{ results[], usage: [id, count][] }',
  concepts: ['hierarchical quotas', 'atomic multi-level checks', 'noisy neighbours', 'oversubscription'],
  prerequisites: ['Problem 29 (rate limiters)'],
  intuition: 'A request spends from several wallets at once. If any wallet is empty, nobody pays.',
  algorithm: ['Walk key → root.', 'If any node is full: reject.', 'Else increment every node.'],
  pseudocode: ['chain = path(key → root)', 'if any used[n] >= limit[n]: reject(first such n)', 'else for n in chain: used[n] += 1'],
  solve,
  code: [
    { src: 'if (chain.includes(cur)) throw new Error', what: 'Cycle guard.', why: 'A misconfigured tree would loop forever.', how: 'Tracks nodes on the path.' },
    { src: 'const full = chain.find((n) => (used.get(n.id) ?? 0) >= n.limit);', what: 'Checks every level first.', why: 'Partial consumption would leak quota from upper levels on rejected requests.', how: 'Lowest full node first.' },
    { src: "return `rejected:${full.id}`;", what: 'Names the limiting level.', why: 'Clients and support need to know which budget ran out.', how: 'Node id in the result.' },
    { src: 'for (const n of chain) used.set(n.id, (used.get(n.id) ?? 0) + 1);', what: 'Consumes at all levels.', why: 'Each level enforces its own promise.', how: 'Only after all checks pass.', alternative: 'In a distributed gateway this check-and-increment needs an atomic script or a single owner per tree.' },
  ],
  sample: { nodes, requests: ['k1', 'k1', 'k1', 'k2', 'k2', 'k3', 'k3', 'k3'] },
  cases: [
    { name: 'three levels in action', kind: 'example', input: { nodes, requests: ['k1', 'k1', 'k1', 'k2', 'k2', 'k3', 'k3', 'k3'] }, expected: { results: ['ok', 'ok', 'rejected:k1', 'ok', 'rejected:a', 'ok', 'ok', 'rejected:acme'], usage: [['a', 3], ['acme', 5], ['b', 2], ['k1', 2], ['k2', 1], ['k3', 2]] }, why: 'Key, team and organisation limits each bite once.' },
    { name: 'zero limit key', kind: 'edge', input: { nodes: [{ id: 'org', parent: null, limit: 10 }, { id: 'k', parent: 'org', limit: 0 }], requests: ['k'] }, expected: { results: ['rejected:k'], usage: [['k', 0], ['org', 0]] }, why: 'A disabled key consumes nothing.' },
    { name: 'noisy neighbour', kind: 'failure', input: { nodes: [{ id: 'org', parent: null, limit: 3 }, { id: 't1', parent: 'org', limit: 3 }, { id: 't2', parent: 'org', limit: 3 }, { id: 'x', parent: 't1', limit: 9 }, { id: 'y', parent: 't2', limit: 9 }], requests: ['x', 'x', 'x', 'y'] }, expected: { results: ['ok', 'ok', 'ok', 'rejected:org'], usage: [['org', 3], ['t1', 3], ['t2', 0], ['x', 3], ['y', 0]] }, why: 'Team limits add up to more than the org’s, so one team starves the other.' },
  ],
  invalid: [{ name: 'unknown key', input: { nodes, requests: ['k9'] }, error: 'Unknown key', why: 'No quota defined.' }],
  failureScenarios: ['Oversubscribed child limits let one team starve another (the failure case).', 'Non-atomic multi-level updates leak or double-count quota under concurrency.'],
  alternatives: [
    { name: 'Reserved share per team', tradeoff: 'No starvation; unused capacity is wasted.' },
    { name: 'Flat per-key limits', tradeoff: 'Simple; no organisation-wide cap.' },
  ],
  complexity: { time: 'O(requests × depth)', space: 'O(nodes)', note: '' },
  mistakes: ['Consuming some levels before finding a full one.', 'Checking only the key.', 'Assuming child limits sum to the parent.'],
  hints: ['Which wallets does this request spend from?', 'Is any empty?', 'What happens to the others if one is?'],
  practice: ['Give each team a guaranteed minimum.', 'Add window resets.'],
  assessment: [
    { competency: 'predictive', prompt: 'Key limit 5 used 1; team limit 2 used 2. Result?', options: ['rejected by team', 'ok', 'rejected by key'], answer: 0, why: 'Team is full.' },
    { competency: 'conceptual', prompt: 'Why consume all levels or none?', answer: 'Otherwise rejected requests still use up parent quota, unfairly blocking others.', why: 'Atomicity.' },
  ],
};
