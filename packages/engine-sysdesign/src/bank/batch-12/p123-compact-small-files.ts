import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SmallFilesInput { readonly sizes: ReadonlyArray<number>; readonly target: number }

export interface SmallFilesOutput { readonly groups: ReadonlyArray<ReadonlyArray<number>>; readonly filesAfter: number; readonly rewritten: number }

export function solve(input: SmallFilesInput, rec: Recorder): SmallFilesOutput {
  if (!(input.target > 0) || input.sizes.some((s) => s < 0)) throw new Error('Target must be positive and sizes non-negative');
  const groups: number[][] = [];
  let filesAfter = 0;
  let rewritten = 0;
  let cur: number[] = [];
  let sum = 0;
  const close = (): void => {
    if (cur.length === 0) return;
    filesAfter++;
    if (cur.length > 1) { groups.push(cur); rewritten += sum; }
    rec.step(cur.length > 1 ? `merge files [${cur.join(', ')}] → ${String(sum)}` : `keep file ${String(cur[0])} as is`, { sum });
    cur = [];
    sum = 0;
  };
  input.sizes.forEach((s, i) => {
    if (cur.length > 0 && sum + s > input.target) close();
    cur.push(i);
    sum += s;
  });
  close();
  return { groups, filesAfter, rewritten };
}

export const p123: BankProblem<SmallFilesInput, SmallFilesOutput> = {
  id: 'sd-123',
  source: { number: 123, title: 'Compact Adjacent Small Files', section: 'Big Data Processing', topics: ['Data Lakes', 'Compaction', 'Greedy'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(123, 'Compact Adjacent Small Files', 'Big Data Processing'),
  statement:
    'A data-lake partition holds files in order (sorted by key). Merge only adjacent files, greedily left to right: keep adding the next file to the current group while the group total stays ≤ target; otherwise start a new group. Groups of one file are left untouched. ' +
    'Return the merged groups (file indices), the number of files afterwards, and the bytes rewritten (total size of merged groups).',
  scenario: 'A streaming job writes a tiny file every minute. After a day, queries spend more time opening 1 440 files than reading data, so a compaction job glues neighbours together.',
  requirements: ['Adjacent files only.', 'Greedy grouping.', 'Single files not rewritten.'],
  constraints: ['Sizes in MB; a file larger than target stays alone.'],
  input: '{ sizes, target }',
  output: '{ groups, filesAfter, rewritten }',
  concepts: ['small-file problem', 'compaction', 'greedy packing', 'write amplification'],
  prerequisites: ['Problem 54 (SSTable compaction)'],
  intuition: 'Walk the files in order, filling a bucket up to the target. When the next file would overflow it, seal the bucket and start another.',
  algorithm: ['Accumulate while ≤ target.', 'Close groups on overflow.', 'Count rewritten bytes only for real merges.'],
  pseudocode: ['for f: if cur and sum + f > T: close()', '  cur += f', 'close()'],
  solve,
  code: [
    { src: 'filesAfter++;', what: 'Counts output files.', why: 'Fewer files means faster query planning and opens.', how: 'One per group or untouched file.' },
    { src: 'if (cur.length > 1) { groups.push(cur); rewritten += sum; }', what: 'Only real merges count.', why: 'Rewriting a single file costs I/O for no gain.', how: 'Groups of two or more.' },
    { src: 'if (cur.length > 0 && sum + s > input.target) close();', what: 'Overflow check.', why: 'Output files should not exceed the target size.', how: 'Seal before adding.' },
    { src: 'close();', what: 'Flushes the last group.', why: 'The final run would otherwise be forgotten.', how: 'After the loop.', alternative: 'Bin-packing across non-adjacent files gets fuller files but breaks sort order.' },
  ],
  sample: { sizes: [10, 20, 100, 30, 30, 30, 200, 5, 5], target: 128 },
  cases: [
    { name: 'mixed sizes', kind: 'example', input: { sizes: [10, 20, 100, 30, 30, 30, 200, 5, 5], target: 128 }, expected: { groups: [[0, 1], [3, 4, 5], [7, 8]], filesAfter: 5, rewritten: 130 }, why: '100 and 200 stay alone.' },
    { name: 'no files', kind: 'edge', input: { sizes: [], target: 128 }, expected: { groups: [], filesAfter: 0, rewritten: 0 }, why: 'Nothing to do.' },
    { name: 'a big file splits small ones', kind: 'failure', input: { sizes: [5, 200, 5], target: 128 }, expected: { groups: [], filesAfter: 3, rewritten: 0 }, why: 'Adjacency keeps the two small files apart; only a full re-sort could merge them.' },
  ],
  invalid: [{ name: 'zero target', input: { sizes: [1], target: 0 }, error: 'Target must be positive', why: 'Cannot pack.' }],
  failureScenarios: ['Large files block merging of neighbours (the failure case).', 'Compacting while writers append needs snapshot isolation (problem 126).'],
  alternatives: [
    { name: 'Write bigger files up front (buffering)', tradeoff: 'No compaction; higher latency to visibility.' },
    { name: 'Full rewrite / Z-order', tradeoff: 'Optimal layout; rewrites everything.' },
  ],
  complexity: { time: 'O(files)', space: 'O(files)', note: '' },
  mistakes: ['Rewriting single files.', 'Merging non-adjacent files in sorted data.', 'Forgetting the final group.'],
  hints: ['Does the next file fit?', 'Is the group bigger than one file?', 'What is left at the end?'],
  practice: ['Add a minimum: only merge files smaller than target/4.', 'Compute the average file size before and after.'],
  assessment: [
    { competency: 'predictive', prompt: 'sizes [60, 60, 60], target 128. Groups?', options: ['[[0,1]]', '[[0,1,2]]', '[]'], answer: 0, why: '180 > 128, so the third stays alone.' },
    { competency: 'conceptual', prompt: 'Why are many small files slow for queries?', answer: 'Each file adds open, metadata and planning overhead that dwarfs reading its few bytes.', why: 'Per-file cost.' },
  ],
};
