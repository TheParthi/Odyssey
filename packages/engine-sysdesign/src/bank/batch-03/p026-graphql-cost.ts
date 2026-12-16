import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** A selected field. `first` marks a list field and how many items it asks for. */
export interface FieldNode {
  readonly field: string;
  readonly first?: number;
  readonly children?: ReadonlyArray<FieldNode>;
}

export interface CostInput {
  readonly query: ReadonlyArray<FieldNode>;
  readonly maxCost: number;
}

export interface CostOutput {
  readonly cost: number;
  readonly allowed: boolean;
  /** The path that contributes most, e.g. "posts.comments.author". */
  readonly heaviestPath: string;
}

export function solve(input: CostInput, rec: Recorder): CostOutput {
  if (!(input.maxCost > 0)) throw new Error('maxCost must be positive');
  let cost = 0;
  let heaviest = { path: '', cost: -1 };
  const visit = (nodes: ReadonlyArray<FieldNode>, multiplier: number, prefix: string, depth: number): void => {
    if (depth > 20) throw new Error('Query nested deeper than 20 levels');
    for (const n of nodes) {
      if (n.first !== undefined && (!Number.isInteger(n.first) || n.first < 0)) throw new Error(`${n.field}: first must be a whole number ≥ 0`);
      const path = prefix === '' ? n.field : `${prefix}.${n.field}`;
      const here = multiplier;
      cost += here;
      if (here > heaviest.cost) heaviest = { path, cost: here };
      rec.step(`${path}: resolved ${String(here)} time(s); running cost ${String(cost)}`, { path, here, cost });
      if (n.children !== undefined) visit(n.children, multiplier * (n.first ?? 1), path, depth + 1);
    }
  };
  visit(input.query, 1, '', 0);
  const allowed = cost <= input.maxCost;
  rec.step(`Total ${String(cost)} ${allowed ? '≤' : '>'} limit ${String(input.maxCost)}: ${allowed ? 'run it' : 'reject before running'}`, { cost, allowed });
  return { cost, allowed, heaviestPath: heaviest.path };
}

const feed: ReadonlyArray<FieldNode> = [
  { field: 'viewer', children: [{ field: 'name' }] },
  { field: 'posts', first: 10, children: [{ field: 'title' }, { field: 'comments', first: 20, children: [{ field: 'text' }, { field: 'author', children: [{ field: 'name' }] }] }] },
];

export const p026: BankProblem<CostInput, CostOutput> = {
  id: 'sd-026',
  source: { number: 26, title: 'Analyze GraphQL Query Cost', section: 'Caching', topics: ['GraphQL', 'API Design', 'Trees'], difficulty: 'Medium', access: 'free' },
  credit: credit(26, 'Analyze GraphQL Query Cost', 'Caching'),
  statement:
    'Estimate a GraphQL query’s cost before running it. Every field costs 1 each time it is resolved; a field under a list asking for `first: n` is resolved n times for each of its parent’s resolutions. ' +
    'Return the total cost, whether it is within maxCost, and the path resolved the most times (first found on a tie).',
  scenario: 'One client sends a query for 100 posts × 100 comments × each author’s 100 followers, and the API falls over. Scoring queries up front lets the server reject it in microseconds.',
  requirements: ['Cost = sum over fields of the product of the `first` values above them.', 'A list field itself costs its parent’s multiplier; its children cost more.', 'Refuse negative or fractional `first` and nesting deeper than 20.'],
  constraints: ['Static analysis only: the query is not run.', 'Fragments are assumed already expanded.'],
  input: '{ query: FieldNode[], maxCost }',
  output: '{ cost, allowed, heaviestPath }',
  concepts: ['query complexity analysis', 'multiplicative fan-out', 'depth limits', 'rejecting before work'],
  prerequisites: ['Tree recursion', 'Problem 25 (DataLoader)'],
  intuition: 'Nested lists multiply. 10 posts × 20 comments means 200 comment resolutions, each with its own fields.',
  algorithm: ['Walk the tree depth-first carrying a multiplier.', 'Add the multiplier for each field.', 'Children of a list field get multiplier × first.', 'Compare the total with the limit.'],
  pseudocode: ['visit(nodes, m):', '  for n in nodes: cost += m; visit(n.children, m * (n.first or 1))', 'allowed = cost <= max'],
  solve,
  code: [
    { src: "if (depth > 20) throw new Error('Query nested deeper than 20 levels');", what: 'A hard depth limit.', why: 'Cyclic schemas (user → friends → user …) allow arbitrarily deep queries.', how: 'Checked before descending.' },
    { src: 'cost += here;', what: 'Charges one unit per resolution.', why: 'Each resolution is roughly one unit of server work.', how: 'here is the number of times this field runs.', alternative: 'Per-field weights (a search field costing 10) — more accurate, needs schema annotations.' },
    { src: 'if (n.children !== undefined) visit(n.children, multiplier * (n.first ?? 1), path, depth + 1);', what: 'Multiplies for nested lists.', why: 'This is where expensive queries come from.', how: 'Non-list fields pass the multiplier through unchanged.' },
    { src: 'const allowed = cost <= input.maxCost;', what: 'The accept-or-reject gate.', why: 'Rejecting before execution costs almost nothing.', how: 'Exactly at the limit is allowed.' },
  ],
  sample: { query: feed, maxCost: 500 },
  cases: [
    { name: 'a feed query', kind: 'example', input: { query: feed, maxCost: 1000 }, expected: { cost: 2 + 1 + 10 + 10 + 200 + 200 + 200, allowed: true, heaviestPath: 'posts.comments.text' }, why: 'viewer 1 + name 1; posts 1 + title 10 + comments 10; text 200, author 200, author.name 200.' },
    { name: 'same query, tighter limit', kind: 'failure', input: { query: feed, maxCost: 500 }, expected: { cost: 623, allowed: false, heaviestPath: 'posts.comments.text' }, why: 'Rejected up front.' },
    { name: 'first: 0', kind: 'edge', input: { query: [{ field: 'posts', first: 0, children: [{ field: 'title' }] }], maxCost: 10 }, expected: { cost: 1, allowed: true, heaviestPath: 'posts' }, why: 'An empty page costs only the list field.' },
  ],
  invalid: [{ name: 'negative first', input: { query: [{ field: 'x', first: -1, children: [] }], maxCost: 10 }, error: 'whole number', why: 'Meaningless page size.' }],
  failureScenarios: ['Clients that omit `first` get the server default page size, which the estimate must use too or it under-counts.', 'Static cost ignores data skew: one author with a million followers costs far more than the estimate.'],
  alternatives: [
    { name: 'Depth limit only', tradeoff: 'Trivial; misses wide queries that are shallow but huge.' },
    { name: 'Persisted (allow-listed) queries', tradeoff: 'Only pre-approved queries run; removes the problem for first-party clients, not public APIs.' },
    { name: 'Runtime timeouts', tradeoff: 'Catches everything eventually, after the work has been spent.' },
  ],
  complexity: { time: 'O(fields)', space: 'O(depth)', note: 'One walk of the query tree.' },
  mistakes: ['Adding page sizes instead of multiplying them.', 'Charging the list field n times instead of its children.', 'Forgetting default page sizes.'],
  hints: ['How many times does a comment’s text resolve for 10 posts × 20 comments?', 'Carry that number down the tree.', 'Add it at each field.'],
  practice: ['Give `search` a weight of 10 and recompute.', 'Find the largest `first` on comments that keeps the feed under 500.'],
  assessment: [
    { competency: 'predictive', prompt: 'users(first: 5) { posts(first: 4) { id } }. Cost?', options: ['10', '25', '26', '20'], answer: 2, why: 'users 1 + posts 5 + id 20.' },
    { competency: 'conceptual', prompt: 'Why reject on estimated cost instead of just timing out?', answer: 'Rejection costs almost nothing and protects shared resources; a timeout has already spent the work.', why: 'Fail early.' },
  ],
};
