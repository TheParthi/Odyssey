import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface JoinOrderInput {
  readonly tables: Readonly<Record<string, number>>;
  readonly joins: ReadonlyArray<{ readonly a: string; readonly b: string; readonly sel: number }>;
}

export interface JoinOrderOutput { readonly order: ReadonlyArray<string>; readonly cost: number }

export function solve(input: JoinOrderInput, rec: Recorder): JoinOrderOutput {
  const names = Object.keys(input.tables).sort();
  const sel = (x: string, y: string): number | undefined => input.joins.find((j) => (j.a === x && j.b === y) || (j.a === y && j.b === x))?.sel;
  let best: { order: string[]; cost: number } | null = null;
  const walk = (order: string[], size: number, cost: number): void => {
    if (best !== null && cost >= best.cost) return;
    if (order.length === names.length) { best = { order: [...order], cost }; rec.step(`New best ${order.join(' ⋈ ')} cost ${String(Math.round(cost))}`, { order: [...order] }); return; }
    for (const t of names) {
      if (order.includes(t)) continue;
      const card = input.tables[t] ?? 0;
      if (order.length === 0) { walk([t], card, 0); continue; }
      const preds = order.map((o) => sel(o, t)).filter((s): s is number => s !== undefined);
      if (preds.length === 0) continue;
      const next = preds.reduce((acc, s) => acc * s, size * card);
      walk([...order, t], next, cost + next);
    }
  };
  walk([], 0, 0);
  const found = best as { order: string[]; cost: number } | null;
  if (found === null) throw new Error('No join order exists without a cross product');
  return { order: found.order, cost: Math.round(found.cost) };
}

export const p069: BankProblem<JoinOrderInput, JoinOrderOutput> = {
  id: 'sd-069',
  source: { number: 69, title: 'Optimize a Left-Deep Join Order', section: 'Databases', topics: ['Query Optimization', 'Databases', 'Backtracking'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(69, 'Optimize a Left-Deep Join Order', 'Databases'),
  statement:
    'Choose the order to join tables in a left-deep plan ((A ⋈ B) ⋈ C) ⋈ … . Each table has a row count; each join predicate between two tables has a selectivity. Adding table t to an intermediate result of size s gives s × |t| × (product of selectivities between t and tables already joined). Cross products (adding a table with no predicate to the joined set) are not allowed. ' +
    'Cost = sum of all intermediate result sizes (including the final one). Use backtracking with pruning; return the cheapest order (alphabetically first on ties) and its cost rounded to an integer.',
  scenario: 'A query joins orders, customers and a tiny promotions table. Starting with the wrong table makes the database shuffle millions of rows it later throws away.',
  requirements: ['No cross products.', 'Prune partial plans already as costly as the best.', 'Tie-break by alphabetical order sequence.'],
  constraints: ['Independent selectivities; small number of tables.'],
  input: '{ tables: { name: rows }, joins: [{ a, b, sel }] }',
  output: '{ order, cost }',
  concepts: ['cost-based optimization', 'cardinality estimation', 'left-deep plans', 'branch and bound'],
  prerequisites: ['Backtracking', 'Problem 68'],
  intuition: 'Joins that shrink the data early make every later step cheaper. Try orders one table at a time and abandon any prefix that already costs more than the best full plan.',
  algorithm: ['Try each table as the start.', 'Extend only with tables connected by a predicate.', 'Prune when partial cost ≥ best.', 'Keep the cheapest complete order.'],
  pseudocode: ['walk(order, size, cost): if cost >= best: return', '  if complete: best = order', '  for t connected to order: walk(order + t, size·|t|·sel, cost + that)'],
  solve,
  code: [
    { src: 'if (best !== null && cost >= best.cost) return;', what: 'Branch-and-bound pruning.', why: 'Costs only grow, so this prefix can never win.', how: 'Compare with the best complete plan.' },
    { src: 'if (preds.length === 0) continue;', what: 'No cross products.', why: 'A cross product multiplies row counts with no filtering.', how: 'Skip tables not connected to the joined set.' },
    { src: 'const next = preds.reduce((acc, s) => acc * s, size * card);', what: 'Cardinality estimate.', why: 'Every applicable predicate filters the combined rows.', how: 'Size × rows × selectivities.' },
    { src: 'walk([...order, t], next, cost + next);', what: 'Extends the plan.', why: 'Cost sums every intermediate result the engine must produce.', how: 'Recurse with the larger plan.', alternative: 'Selinger-style dynamic programming over table subsets avoids re-exploring the same set in different orders.' },
  ],
  sample: { tables: { R: 1000, S: 100, T: 10 }, joins: [{ a: 'R', b: 'S', sel: 0.01 }, { a: 'S', b: 'T', sel: 0.1 }] },
  cases: [
    { name: 'chain R–S–T', kind: 'example', input: { tables: { R: 1000, S: 100, T: 10 }, joins: [{ a: 'R', b: 'S', sel: 0.01 }, { a: 'S', b: 'T', sel: 0.1 }] }, expected: { order: ['S', 'T', 'R'], cost: 1100 }, why: 'S ⋈ T gives 100 rows, then R brings 1000: 1100, versus 2000 starting with R and S.' },
    { name: 'one table', kind: 'edge', input: { tables: { A: 50 }, joins: [] }, expected: { order: ['A'], cost: 0 }, why: 'No joins.' },
    { name: 'smallest table first is a trap', kind: 'failure', input: { tables: { A: 10, B: 1000, C: 1000 }, joins: [{ a: 'A', b: 'B', sel: 1 }, { a: 'B', b: 'C', sel: 0.0001 }, { a: 'A', b: 'C', sel: 1 }] }, expected: { order: ['B', 'C', 'A'], cost: 1100 }, why: 'Starting from tiny A gives 10 000 rows at once (cost 11 000); the selective B–C join must come first.' },
  ],
  invalid: [{ name: 'disconnected tables', input: { tables: { A: 1, B: 1 }, joins: [] }, error: 'cross product', why: 'No legal plan.' }],
  failureScenarios: ['Greedy “smallest first” picks a plan 10× worse (the failure case).', 'Wrong selectivity estimates (correlated columns) mislead the optimizer.'],
  alternatives: [
    { name: 'Dynamic programming over subsets', tradeoff: 'Optimal and shares work; O(2ⁿ) memory.' },
    { name: 'Greedy heuristics', tradeoff: 'Fast for many tables; can be far from optimal.' },
  ],
  complexity: { time: 'O(n!) worst case', space: 'O(n)', note: 'Pruning cuts most branches in practice.' },
  mistakes: ['Allowing cross products.', 'Applying only one predicate when several connect.', 'Pruning with > instead of ≥ and losing the tie-break.'],
  hints: ['Which join shrinks the data most?', 'Which tables can legally come next?', 'When can you stop exploring a prefix?'],
  practice: ['Add a fourth table and count how many prefixes pruning skips.', 'Rewrite with dynamic programming over subsets.'],
  assessment: [
    { competency: 'predictive', prompt: '|X|=100, |Y|=100, sel 0.5. Size of X ⋈ Y?', options: ['5000', '10000', '50'], answer: 0, why: '100 × 100 × 0.5.' },
    { competency: 'conceptual', prompt: 'Why avoid cross products in join ordering?', answer: 'They multiply row counts with no filtering, producing huge intermediate results.', why: 'Cardinality explosion.' },
  ],
};
