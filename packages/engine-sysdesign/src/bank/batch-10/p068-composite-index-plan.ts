import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface IndexPlanInput {
  readonly index: ReadonlyArray<string>;
  readonly where: ReadonlyArray<{ readonly col: string; readonly op: '=' | 'range' }>;
  readonly orderBy: ReadonlyArray<string>;
  readonly select: ReadonlyArray<string>;
}

export interface IndexPlanOutput {
  readonly access: 'seek' | 'full-scan';
  readonly used: ReadonlyArray<string>;
  readonly residual: ReadonlyArray<string>;
  readonly covering: boolean;
  readonly sortAvoided: boolean;
}

export function solve(input: IndexPlanInput, rec: Recorder): IndexPlanOutput {
  if (input.index.length === 0) throw new Error('Index needs at least one column');
  const pred = new Map(input.where.map((w) => [w.col, w.op]));
  const used: string[] = [];
  let equalities = 0;
  for (const col of input.index) {
    const op = pred.get(col);
    if (op === undefined) { rec.step(`${col}: no predicate → prefix ends`, { used: [...used] }); break; }
    used.push(col);
    if (op === 'range') { rec.step(`${col}: range → used, prefix ends after it`, { used: [...used] }); break; }
    equalities++;
    rec.step(`${col}: equality → used`, { used: [...used] });
  }
  const residual = input.where.map((w) => w.col).filter((c) => !used.includes(c));
  const needed = new Set([...input.select, ...input.where.map((w) => w.col), ...input.orderBy]);
  const covering = [...needed].every((c) => input.index.includes(c));
  const sortAvoided = input.orderBy.length === 0 || (used.length > 0 && input.orderBy.every((c, i) => input.index[equalities + i] === c));
  const access = used.length > 0 ? 'seek' : 'full-scan';
  rec.step(`${access}; residual [${residual.join(', ')}]; covering ${String(covering)}; sort avoided ${String(sortAvoided)}`, { access });
  return { access, used, residual, covering, sortAvoided };
}

const index = ['country', 'city', 'age'];

export const p068: BankProblem<IndexPlanInput, IndexPlanOutput> = {
  id: 'sd-068',
  source: { number: 68, title: 'Classify a Composite Index Plan', section: 'Databases', topics: ['Indexing', 'Query Optimization', 'Covering Indexes', 'Databases'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(68, 'Classify a Composite Index Plan', 'Databases'),
  statement:
    'Given a B-tree index on columns in order and a query (WHERE predicates that are equality or range, ORDER BY columns ascending, SELECT columns), classify how the index helps. Walk the index left to right: an equality predicate uses the column and continues; a range predicate uses it and stops; a missing predicate stops. ' +
    'Report access ("seek" if any column is used, else "full-scan"), the used columns, residual predicate columns (filtered after reading), covering (every column the query touches is in the index), and sortAvoided (ORDER BY empty, or a seek whose ORDER BY equals the index columns right after the equality prefix).',
  scenario: 'A slow query log shows a query that “has an index” but still scans millions of rows. Reading the plan this way explains why.',
  requirements: ['Leftmost-prefix rule.', 'Range stops the prefix.', 'Covering and sort analysis as defined.'],
  constraints: ['Ascending order only; one index.'],
  input: '{ index, where: [{ col, op }], orderBy, select }',
  output: '{ access, used, residual, covering, sortAvoided }',
  concepts: ['composite B-tree indexes', 'leftmost prefix', 'covering (index-only) scans', 'sort elimination'],
  prerequisites: ['B-trees'],
  intuition: 'A composite index is a phone book sorted by surname, then first name. You can jump to “Smith, John”, or to all Smiths, but not straight to every John.',
  algorithm: ['Walk index columns until a gap or after a range.', 'Residual = predicates not used.', 'Covering if all touched columns are in the index.', 'Order is free if ORDER BY continues after the equalities.'],
  pseudocode: ['for col in index: if no pred: break; used += col; if range: break', 'sortAvoided = orderBy == index[eq : eq + len(orderBy)]'],
  solve,
  code: [
    { src: "if (op === undefined) { rec.step(`${col}: no predicate → prefix ends`, { used: [...used] }); break; }", what: 'Leftmost-prefix gap.', why: 'Without a value for this column the later columns are not sorted globally.', how: 'Stop walking.' },
    { src: "if (op === 'range') { rec.step(`${col}: range → used, prefix ends after it`, { used: [...used] }); break; }", what: 'Range stops the seek.', why: 'Within a range the next column is not in one sorted run.', how: 'Use it, then stop.' },
    { src: 'const covering = [...needed].every((c) => input.index.includes(c));', what: 'Index-only check.', why: 'If the index has every column, the table itself is never read.', how: 'All touched columns.' },
    { src: 'const sortAvoided = input.orderBy.length === 0 || (used.length > 0 && input.orderBy.every((c, i) => input.index[equalities + i] === c));', what: 'Sort elimination.', why: 'After fixing the equality columns, rows come out ordered by the next columns.', how: 'ORDER BY must continue right there.', alternative: 'An index full scan in index order can also avoid a sort, at the cost of reading everything.' },
  ],
  sample: { index, where: [{ col: 'country', op: '=' }, { col: 'age', op: 'range' }], orderBy: ['city'], select: ['country', 'city', 'age'] },
  cases: [
    { name: 'equality, gap, range', kind: 'example', input: { index, where: [{ col: 'country', op: '=' }, { col: 'age', op: 'range' }], orderBy: ['city'], select: ['country', 'city', 'age'] }, expected: { access: 'seek', used: ['country'], residual: ['age'], covering: true, sortAvoided: true }, why: 'city has no predicate, so age is filtered after the seek, but rows still arrive ordered by city.' },
    { name: 'range in the middle', kind: 'example', input: { index, where: [{ col: 'country', op: '=' }, { col: 'city', op: 'range' }, { col: 'age', op: '=' }], orderBy: [], select: ['name'] }, expected: { access: 'seek', used: ['country', 'city'], residual: ['age'], covering: false, sortAvoided: true }, why: 'The range on city stops the prefix; name needs the table.' },
    { name: 'no predicates', kind: 'edge', input: { index, where: [], orderBy: [], select: ['name'] }, expected: { access: 'full-scan', used: [], residual: [], covering: false, sortAvoided: true }, why: 'Nothing to seek on.' },
    { name: 'skipping the leading column', kind: 'failure', input: { index, where: [{ col: 'city', op: '=' }], orderBy: ['age'], select: ['name'] }, expected: { access: 'full-scan', used: [], residual: ['city'], covering: false, sortAvoided: false }, why: 'The index exists but starts with country, so a query on city alone cannot use it.' },
  ],
  invalid: [{ name: 'empty index', input: { index: [], where: [], orderBy: [], select: [] }, error: 'at least one column', why: 'Not an index.' }],
  failureScenarios: ['Filtering on a non-leading column scans everything (the failure case).', 'Putting a range column first wastes the columns after it.'],
  alternatives: [
    { name: 'Reorder index columns (equality first, range last)', tradeoff: 'Serves this query; may break others.' },
    { name: 'Separate single-column indexes', tradeoff: 'Flexible; index-merge is slower than one composite seek.' },
  ],
  complexity: { time: 'O(index + where + select)', space: 'O(columns)', note: '' },
  mistakes: ['Thinking any indexed column can be sought.', 'Continuing the prefix past a range.', 'Ignoring that SELECT * defeats covering.'],
  hints: ['Does the query fix the first index column?', 'Where does the prefix stop?', 'Is every column it needs inside the index?'],
  practice: ['Design the best index for WHERE city = ? AND age > ? ORDER BY age.', 'Add descending order support.'],
  assessment: [
    { competency: 'predictive', prompt: 'Index (a, b). WHERE b = 1. Access?', options: ['full-scan', 'seek'], answer: 0, why: 'Leading column a is unconstrained.' },
    { competency: 'conceptual', prompt: 'What makes an index covering?', answer: 'Every column the query reads, filters or sorts on is stored in the index, so the table is not touched.', why: 'Index-only scan.' },
  ],
};
