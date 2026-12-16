import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface EtlInput {
  readonly rows: ReadonlyArray<{ readonly id: string; readonly name: string; readonly amount: string }>;
  /** Which row wins when an id repeats. */
  readonly keep: 'first' | 'last';
}

export interface EtlOutput {
  readonly loaded: ReadonlyArray<{ readonly id: string; readonly name: string; readonly cents: number }>;
  readonly rejected: ReadonlyArray<{ readonly row: number; readonly reason: string }>;
}

export function solve(input: EtlInput, rec: Recorder): EtlOutput {
  if (input.keep !== 'first' && input.keep !== 'last') throw new Error('keep must be "first" or "last"');
  const rejected: Array<{ row: number; reason: string }> = [];
  const byId = new Map<string, { id: string; name: string; cents: number }>();
  input.rows.forEach((r, i) => {
    const id = r.id.trim();
    if (id === '') { rejected.push({ row: i, reason: 'missing id' }); rec.step(`row ${String(i)}: missing id → rejected`, { i }); return; }
    const amount = r.amount.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(amount)) { rejected.push({ row: i, reason: 'bad amount' }); rec.step(`row ${String(i)}: amount "${r.amount}" is not a plain decimal → rejected`, { i }); return; }
    const cents = Math.round(Number(amount) * 100);
    const clean = { id, name: r.name.trim(), cents };
    if (input.keep === 'last' || !byId.has(id)) byId.set(id, clean);
    rec.step(`row ${String(i)}: ${id} "${clean.name}" ${String(cents)}¢ ${byId.get(id) === clean ? 'kept' : 'dropped (duplicate id)'}`, { i });
  });
  const loaded = [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { loaded, rejected };
}

const rows = [
  { id: '1', name: ' Ann ', amount: '12.50' },
  { id: '2', name: 'Bob', amount: 'abc' },
  { id: '', name: 'X', amount: '1' },
  { id: '1', name: 'Ann', amount: '13.00' },
  { id: '3', name: 'Cy', amount: '0.5' },
];

export const p118: BankProblem<EtlInput, EtlOutput> = {
  id: 'sd-118',
  source: { number: 118, title: 'Execute an ETL Transform Pipeline', section: 'Big Data Processing', topics: ['ETL', 'Data Pipelines', 'Simulation'], difficulty: 'Easy', access: 'free' },
  credit: credit(118, 'Execute an ETL Transform Pipeline', 'Big Data Processing'),
  statement:
    'Run extracted rows through a transform stage before loading: (1) reject rows with an empty id; (2) trim names; (3) parse amount as a plain decimal with at most two places into integer cents, rejecting anything else; (4) for repeated ids keep the first or last valid row as configured. ' +
    'Return loaded rows sorted by id and the rejected row indexes with reasons.',
  scenario: 'A nightly job copies payments from a partner’s CSV export into the warehouse. Bad rows must be set aside for review, not crash the job or slip in silently.',
  requirements: ['Stages in the stated order.', 'Integer cents, never floats, in the output.', 'Reject reasons: "missing id", "bad amount".'],
  constraints: ['No currency symbols or thousands separators are accepted.'],
  input: '{ rows: [{ id, name, amount }], keep }',
  output: '{ loaded: [{ id, name, cents }], rejected: [{ row, reason }] }',
  concepts: ['extract-transform-load', 'validation and quarantine', 'deduplication', 'money as integers'],
  prerequisites: ['Regular expressions'],
  intuition: 'Clean what you can, set aside what you cannot, and never let one bad row stop the batch.',
  algorithm: ['Per row: validate id, parse amount, trim name.', 'Deduplicate by id.', 'Sort and load.'],
  pseudocode: ['for i, r in rows:', '  if not r.id: reject(i, missing id)', '  elif not decimal(r.amount): reject(i, bad amount)', '  else: upsert by id per keep'],
  solve,
  code: [
    { src: "if (id === '') { rejected.push({ row: i, reason: 'missing id' });", what: 'Quarantines rows without a key.', why: 'They cannot be deduplicated or joined.', how: 'Records the row index and reason.' },
    { src: 'if (!/^\\d+(\\.\\d{1,2})?$/.test(amount))', what: 'Strict amount format.', why: 'Guessing at "1,000" or "abc" corrupts money data silently.', how: 'Digits, optional dot and up to two decimals.' },
    { src: 'const cents = Math.round(Number(amount) * 100);', what: 'Converts to integer cents.', why: 'Floating-point money accumulates rounding errors.', how: 'Round after scaling.', alternative: 'Parse the two parts as integers to avoid floating point entirely.' },
    { src: "if (input.keep === 'last' || !byId.has(id)) byId.set(id, clean);", what: 'Deduplicates by id.', why: 'Exports often repeat corrected rows.', how: 'Last overwrites; first keeps the original.' },
  ],
  sample: { rows, keep: 'last' },
  cases: [
    { name: 'mixed batch', kind: 'example', input: { rows, keep: 'last' }, expected: { loaded: [{ id: '1', name: 'Ann', cents: 1300 }, { id: '3', name: 'Cy', cents: 50 }], rejected: [{ row: 1, reason: 'bad amount' }, { row: 2, reason: 'missing id' }] }, why: 'The corrected row for id 1 wins.' },
    { name: 'empty extract', kind: 'edge', input: { rows: [], keep: 'first' }, expected: { loaded: [], rejected: [] }, why: 'Nothing to do.' },
    { name: 'locale-formatted amount', kind: 'failure', input: { rows: [{ id: '9', name: 'Dee', amount: '1,000.00' }], keep: 'first' }, expected: { loaded: [], rejected: [{ row: 0, reason: 'bad amount' }] }, why: 'Rejected, not misread as 1.00 — someone must fix the export format.' },
  ],
  invalid: [{ name: 'unknown keep mode', input: { rows: [], keep: 'middle' as 'first' }, error: 'keep must be', why: 'Configuration error.' }],
  failureScenarios: ['Silent coercion of bad amounts loads wrong money values.', 'A schema change upstream sends every row to quarantine — alert on reject rate.'],
  alternatives: [
    { name: 'ELT (load raw, transform in the warehouse)', tradeoff: 'Keeps raw data; bad rows reach the warehouse.' },
    { name: 'Fail the whole batch on any bad row', tradeoff: 'Simple guarantee; one typo blocks everything.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: 'Sort dominates.' },
  mistakes: ['Storing money as floats.', 'Dropping bad rows without recording them.', 'Deduplicating before validating.'],
  hints: ['Which rows cannot be loaded at all?', 'How do you represent 12.50 exactly?', 'Which duplicate wins?'],
  practice: ['Add a currency column and reject unknown currencies.', 'Report the reject rate and fail the job above 5%.'],
  assessment: [
    { competency: 'predictive', prompt: 'Amount " 7.05 " after trimming. Cents?', options: ['705', '7', 'rejected'], answer: 0, why: 'Valid decimal.' },
    { competency: 'conceptual', prompt: 'Why quarantine bad rows instead of failing the job?', answer: 'Good data still arrives on time, and bad rows are kept with reasons for someone to fix.', why: 'Resilient pipelines.' },
  ],
};
