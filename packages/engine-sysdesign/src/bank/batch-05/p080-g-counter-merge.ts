import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface GCounterInput {
  readonly a: Readonly<Record<string, number>>;
  readonly b: Readonly<Record<string, number>>;
}

export interface GCounterOutput {
  readonly merged: Readonly<Record<string, number>>;
  readonly value: number;
}

export function solve(input: GCounterInput, rec: Recorder): GCounterOutput {
  for (const [side, s] of [['a', input.a], ['b', input.b]] as const) {
    for (const [k, v] of Object.entries(s)) if (!Number.isInteger(v) || v < 0) throw new Error(`${side}.${k}: counts must be non-negative whole numbers`);
  }
  const keys = [...new Set([...Object.keys(input.a), ...Object.keys(input.b)])].sort();
  const merged: Record<string, number> = {};
  let value = 0;
  for (const k of keys) {
    const m = Math.max(input.a[k] ?? 0, input.b[k] ?? 0);
    merged[k] = m;
    value += m;
    rec.step(`${k}: max(${String(input.a[k] ?? 0)}, ${String(input.b[k] ?? 0)}) = ${String(m)}`, { merged: { ...merged }, value });
  }
  return { merged, value };
}

export const p080: BankProblem<GCounterInput, GCounterOutput> = {
  id: 'sd-080',
  source: { number: 80, title: 'Merge Two G-Counters', section: 'Distributed System Concepts', topics: ['CRDT', 'G-Counter', 'Eventual Consistency'], difficulty: 'Medium', access: 'free' },
  credit: credit(80, 'Merge Two G-Counters', 'Distributed System Concepts'),
  statement:
    'A grow-only counter (G-counter) keeps one entry per replica: how many increments that replica has made. Merge two replicas’ states by taking, for every replica id, the larger of the two entries (missing = 0). Return the merged state (keys sorted) and the counter’s value, the sum of entries.',
  scenario: 'Three data centres count video views without coordinating. Each increments only its own entry; they exchange states now and then and must agree without double-counting.',
  requirements: ['Entry-wise max.', 'Value = sum of merged entries.', 'Refuse negative or fractional counts.'],
  constraints: ['Grow-only: no decrements (that needs a PN-counter, two G-counters).'],
  input: '{ a: { replica: count }, b: { replica: count } }',
  output: '{ merged, value }',
  concepts: ['CRDTs', 'join (max) is commutative, associative, idempotent', 'eventual consistency', 'per-replica state'],
  prerequisites: ['Hash maps'],
  intuition: 'Each replica only ever grows its own entry, so the bigger number for that replica is simply the more recent one. Max can never double count.',
  algorithm: ['Union of replica ids.', 'For each: max of the two entries.', 'Sum them.'],
  pseudocode: ['for k in keys(a) ∪ keys(b): merged[k] = max(a[k] or 0, b[k] or 0)', 'value = sum(merged)'],
  solve,
  code: [
    { src: 'if (!Number.isInteger(v) || v < 0) throw new Error', what: 'Validates entries.', why: 'Counts are increments made, never negative.', how: 'Checks both states.' },
    { src: 'const keys = [...new Set([...Object.keys(input.a), ...Object.keys(input.b)])].sort();', what: 'Every replica seen by either side.', why: 'A replica unknown to one side counts as 0 there.', how: 'Sorted for a stable output.' },
    { src: 'const m = Math.max(input.a[k] ?? 0, input.b[k] ?? 0);', what: 'The merge rule.', why: 'Max is idempotent: merging the same state twice changes nothing.', how: 'Missing = 0.', alternative: 'Summing the two states double-counts every increment both sides already know about.' },
    { src: 'value += m;', what: 'The counter’s value.', why: 'Total increments across all replicas.', how: 'Sum of merged entries.' },
  ],
  sample: { a: { dc1: 3, dc2: 1 }, b: { dc1: 2, dc2: 4, dc3: 1 } },
  cases: [
    { name: 'two diverged replicas', kind: 'example', input: { a: { dc1: 3, dc2: 1 }, b: { dc1: 2, dc2: 4, dc3: 1 } }, expected: { merged: { dc1: 3, dc2: 4, dc3: 1 }, value: 8 }, why: 'Each entry takes its larger side.' },
    { name: 'the same state delivered twice', kind: 'failure', input: { a: { dc1: 5 }, b: { dc1: 5 } }, expected: { merged: { dc1: 5 }, value: 5 }, why: 'A duplicate message must not change the count — it does not, because max is idempotent.' },
    { name: 'one side empty', kind: 'edge', input: { a: {}, b: { dc2: 2 } }, expected: { merged: { dc2: 2 }, value: 2 }, why: 'A new replica knows nothing yet.' },
  ],
  invalid: [{ name: 'negative entry', input: { a: { dc1: -1 }, b: {} }, error: 'non-negative whole numbers', why: 'Not a G-counter.' }],
  failureScenarios: ['Two replicas sharing one id overwrite each other’s increments.', 'State grows with the number of replicas ever seen.'],
  alternatives: [
    { name: 'PN-counter', tradeoff: 'Supports decrements with two G-counters; twice the state.' },
    { name: 'Central counter', tradeoff: 'Exact and tiny; every increment needs the network.' },
  ],
  complexity: { time: 'O(r log r)', space: 'O(r)', note: 'r replica ids; the sort is for presentation.' },
  mistakes: ['Adding states instead of taking the max.', 'Letting a replica increment another replica’s entry.', 'Forgetting ids present on one side only.'],
  hints: ['Who is allowed to change each entry?', 'Which of two values for one entry is newer?', 'What happens if you merge twice?'],
  practice: ['Merge (a ⊔ b) ⊔ c and a ⊔ (b ⊔ c) for three states and compare.', 'Design a PN-counter merge.'],
  assessment: [
    { competency: 'predictive', prompt: 'a = {x: 2}, b = {x: 2, y: 3}. Value?', options: ['5', '7', '3'], answer: 0, why: 'max(2,2) + 3.' },
    { competency: 'conceptual', prompt: 'Why must a CRDT merge be idempotent?', answer: 'States may be delivered more than once; applying a duplicate must not change the result.', why: 'At-least-once delivery.' },
  ],
};
