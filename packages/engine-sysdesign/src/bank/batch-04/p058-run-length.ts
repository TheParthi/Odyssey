import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RleInput {
  /** A column of values, as a columnar store would hold it. */
  readonly values: ReadonlyArray<string | number>;
}

export interface RleOutput {
  /** [value, run length] pairs. */
  readonly runs: ReadonlyArray<readonly [string | number, number]>;
  /** values.length ÷ runs.length: how many values each stored run stands for, on average. */
  readonly valuesPerRun: number;
}

export function solve(input: RleInput, rec: Recorder): RleOutput {
  const runs: Array<[string | number, number]> = [];
  for (const v of input.values) {
    const last = runs.at(-1);
    if (last !== undefined && last[0] === v) last[1]++;
    else runs.push([v, 1]);
  }
  rec.step(`${String(input.values.length)} values → ${String(runs.length)} runs: ${runs.map(([v, n]) => `${String(v)}×${String(n)}`).join(' ')}`, { runs });
  const valuesPerRun = runs.length === 0 ? 0 : input.values.length / runs.length;
  rec.step(`On average each run replaces ${valuesPerRun.toFixed(2)} values${valuesPerRun < 2 ? ' — little or no saving' : ''}`, { valuesPerRun });
  return { runs, valuesPerRun };
}

export function expand(runs: RleOutput['runs']): Array<string | number> {
  return runs.flatMap(([v, n]) => Array.from({ length: n }, () => v));
}

export const p058: BankProblem<RleInput, RleOutput> = {
  id: 'sd-058',
  source: { number: 58, title: 'Run-Length Encode Data', section: 'Database Scaling Techniques', topics: ['Data Compression', 'Encoding', 'Arrays'], difficulty: 'Easy', access: 'free' },
  credit: credit(58, 'Run-Length Encode Data', 'Database Scaling Techniques'),
  statement:
    'Run-length encode a column of values: replace each maximal run of equal consecutive values with one [value, count] pair. Also report how many values each run stands for on average. The encoding must expand back exactly.',
  scenario: 'An analytics table sorted by country stores "IN" 40 million times in a row. Run-length encoding stores it once with a count, and queries can even count rows per country without expanding.',
  requirements: ['Runs are maximal and consecutive only.', 'Values compare exactly (1 and "1" differ).', 'Empty input gives no runs.'],
  constraints: ['Values are strings or numbers.'],
  input: '{ values }',
  output: '{ runs: [value, count][], valuesPerRun }',
  concepts: ['run-length encoding', 'columnar storage', 'sort order and compression', 'operating on compressed data'],
  prerequisites: ['Arrays'],
  intuition: 'Long repeats are cheap to describe: say the value once and how many times it repeats.',
  algorithm: ['Walk the values.', 'Same as the current run: extend it.', 'Different: start a new run.'],
  pseudocode: ['for v in values:', '  if runs and runs.last.value == v: runs.last.count += 1', '  else runs.append((v, 1))'],
  solve,
  code: [
    { src: 'if (last !== undefined && last[0] === v) last[1]++;', what: 'Extends the current run.', why: 'Consecutive equal values collapse into one pair.', how: 'Strict equality, so 1 and "1" stay apart.' },
    { src: 'else runs.push([v, 1]);', what: 'Starts a new run.', why: 'A different value ends the previous run.', how: 'Count starts at 1.' },
    { src: 'const valuesPerRun = runs.length === 0 ? 0 : input.values.length / runs.length;', what: 'Average run length.', why: 'Below about 2 the encoding saves nothing (each pair is two items).', how: 'Guarded for empty input.' },
    { src: 'return runs.flatMap(([v, n]) => Array.from({ length: n }, () => v));', what: 'The decoder.', why: 'Proves the encoding is lossless.', how: 'Repeats each value count times.' },
  ],
  sample: { values: ['IN', 'IN', 'IN', 'US', 'US', 'IN'] },
  cases: [
    { name: 'sorted column', kind: 'example', input: { values: ['IN', 'IN', 'IN', 'US', 'US', 'UK'] }, expected: { runs: [['IN', 3], ['US', 2], ['UK', 1]], valuesPerRun: 2 }, why: 'Six values, three runs.' },
    { name: 'empty and single', kind: 'edge', input: { values: [] }, expected: { runs: [], valuesPerRun: 0 }, why: 'Nothing to encode.' },
    { name: 'types are not mixed', kind: 'edge', input: { values: [1, '1', 1] }, expected: { runs: [[1, 1], ['1', 1], [1, 1]], valuesPerRun: 1 }, why: 'A number and a string are different values.' },
    { name: 'unsorted data does not compress', kind: 'failure', input: { values: ['a', 'b', 'a', 'b'] }, expected: { runs: [['a', 1], ['b', 1], ['a', 1], ['b', 1]], valuesPerRun: 1 }, why: 'Alternating values make the encoding larger — sort order matters.' },
  ],
  invalid: [],
  failureScenarios: ['Unsorted or high-cardinality columns grow under RLE.', 'An update in the middle of a run splits it, which is why columnar stores prefer batch writes.'],
  alternatives: [
    { name: 'Dictionary encoding (problem 62)', tradeoff: 'Helps repeated values that are not consecutive; often combined with RLE on the codes.' },
    { name: 'Delta encoding (problem 48)', tradeoff: 'For steadily changing numbers rather than repeats.' },
  ],
  complexity: { time: 'O(n)', space: 'O(runs)', note: '' },
  mistakes: ['Merging non-adjacent equal values.', 'Treating 1 and "1" as equal.', 'Using RLE on data with no runs.'],
  hints: ['Walk left to right keeping the current run.', 'When does a run end?', 'How would you undo it?'],
  practice: ['Count rows per value directly from the runs.', 'Sort the failure case first and encode again.'],
  assessment: [
    { competency: 'predictive', prompt: 'Runs of [7, 7, 8, 7]?', options: ['[[7, 3], [8, 1]]', '[[7, 2], [8, 1], [7, 1]]', '[[7, 2], [8, 2]]'], answer: 1, why: 'Runs are consecutive only.' },
    { competency: 'transfer', prompt: 'Which column of a log table would you sort by to make RLE effective?', answer: 'A low-cardinality column often filtered on, such as date or service name, so equal values sit together in long runs.', why: 'Sort order design.' },
  ],
};
