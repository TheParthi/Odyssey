import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CommitAttempt {
  readonly writer: string;
  readonly readVersion: number;
  readonly reads: ReadonlyArray<string>;
  readonly writes: ReadonlyArray<string>;
}

export interface LakehouseInput { readonly attempts: ReadonlyArray<CommitAttempt> }

export function solve(input: LakehouseInput, rec: Recorder): ReadonlyArray<string> {
  const log: Array<ReadonlyArray<string>> = [];
  return input.attempts.map((a) => {
    const current = log.length;
    if (a.readVersion < 0 || a.readVersion > current) throw new Error(`${a.writer} read version ${String(a.readVersion)} which does not exist`);
    for (let v = a.readVersion + 1; v <= current; v++) {
      const touched = log[v - 1] ?? [];
      if (touched.some((p) => a.reads.includes(p))) {
        rec.step(`${a.writer}: version ${String(v)} changed partitions it read → conflict`, { v });
        return `conflict with ${String(v)}`;
      }
    }
    log.push(a.writes);
    rec.step(`${a.writer}: ${current === a.readVersion ? 'no concurrent commits' : 'rebased over non-conflicting commits'} → version ${String(log.length)}`, { version: log.length });
    return `committed ${String(log.length)}`;
  });
}

const at = (writer: string, readVersion: number, reads: string[], writes: string[]): CommitAttempt => ({ writer, readVersion, reads, writes });

export const p126: BankProblem<LakehouseInput, ReadonlyArray<string>> = {
  id: 'sd-126',
  source: { number: 126, title: 'Coordinate Optimistic Lakehouse Commits', section: 'Big Data Processing', topics: ['Data Lakehouse', 'Optimistic Concurrency', 'Transactions'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(126, 'Coordinate Optimistic Lakehouse Commits', 'Big Data Processing'),
  statement:
    'A lakehouse table has a commit log; version v is the v-th successful commit and records the partitions it wrote. Writers read the table at some version, then try to commit. In attempt order: if no commit happened since readVersion, the attempt commits. Otherwise it may rebase only if none of the commits after readVersion wrote a partition it read; then it commits at the next version. ' +
    'Else it fails with "conflict with v" (the first such commit). Return the result of each attempt.',
  scenario: 'An ingestion job appends to today’s partition while a compaction job rewrites last week’s. Both can commit; two compactions of the same partition cannot.',
  requirements: ['Optimistic: no locks while writing.', 'Rebase when independent.', 'First conflicting version reported.'],
  constraints: ['Conflicts judged by partition.'],
  input: '{ attempts: [{ writer, readVersion, reads, writes }] }',
  output: 'string[]',
  concepts: ['optimistic concurrency control', 'transaction logs (Delta / Iceberg style)', 'rebase on commit', 'write conflicts'],
  prerequisites: ['Problem 52', 'Problem 123'],
  intuition: 'Everyone works on a private copy and tries to publish. Publishing succeeds if nobody changed what you based your work on; otherwise you redo it.',
  algorithm: ['Check commits after readVersion.', 'Any wrote a partition you read → conflict.', 'Else append to the log.'],
  pseudocode: ['for v in readVersion+1 .. current: if writes[v] ∩ reads: conflict v', 'log.append(writes)'],
  solve,
  code: [
    { src: 'if (a.readVersion < 0 || a.readVersion > current) throw new Error', what: 'Version sanity.', why: 'Nobody can read a version that does not exist yet.', how: 'Bound by the log length.' },
    { src: 'for (let v = a.readVersion + 1; v <= current; v++) {', what: 'Intervening commits.', why: 'Only changes since the writer’s snapshot can invalidate it.', how: 'Walk the newer versions.' },
    { src: 'if (touched.some((p) => a.reads.includes(p))) {', what: 'Conflict test.', why: 'The writer’s output was computed from data that has since changed.', how: 'Overlap of their writes with its reads.' },
    { src: 'log.push(a.writes);', what: 'Atomic commit.', why: 'Real systems use an atomic put-if-absent of the next log file.', how: 'Append as the next version.', alternative: 'Pessimistic table locks avoid retries but serialise all writers.' },
  ],
  sample: { attempts: [at('W1', 0, ['p1'], ['p1']), at('W2', 0, ['p2'], ['p2']), at('W3', 0, ['p1', 'p3'], ['p3']), at('W4', 2, ['p1'], ['p1']), at('W5', 2, [], ['p4'])] },
  cases: [
    { name: 'five writers', kind: 'example', input: { attempts: [at('W1', 0, ['p1'], ['p1']), at('W2', 0, ['p2'], ['p2']), at('W3', 0, ['p1', 'p3'], ['p3']), at('W4', 2, ['p1'], ['p1']), at('W5', 2, [], ['p4'])] }, expected: ['committed 1', 'committed 2', 'conflict with 1', 'committed 3', 'committed 4'], why: 'W2 and W5 rebase; W3 read p1, which W1 changed.' },
    { name: 'no attempts', kind: 'edge', input: { attempts: [] }, expected: [], why: 'Empty log.' },
    { name: 'two compactions of one partition', kind: 'failure', input: { attempts: [at('A', 0, ['p'], ['p']), at('B', 0, ['p'], ['p'])] }, expected: ['committed 1', 'conflict with 1'], why: 'B must redo its work from version 1; with constant contention on one partition, retries can starve.' },
  ],
  invalid: [{ name: 'future version', input: { attempts: [at('X', 3, [], [])] }, error: 'does not exist', why: 'Log is empty.' }],
  failureScenarios: ['Hot partitions cause repeated conflicts and wasted work (the failure case).', 'Blind appends that read nothing never conflict — great for ingestion, wrong for updates.'],
  alternatives: [
    { name: 'Table-level locks', tradeoff: 'No retries; writers wait.' },
    { name: 'Row-level conflict detection', tradeoff: 'Fewer false conflicts; more metadata.' },
  ],
  complexity: { time: 'O(attempts × versions × partitions)', space: 'O(versions)', note: '' },
  mistakes: ['Failing whenever the version moved.', 'Checking writes against writes only.', 'Not re-checking after a rebase.'],
  hints: ['What changed since this writer read?', 'Did any of it touch what the writer read?', 'Which version does it get?'],
  practice: ['Add retries: a conflicting writer re-reads and tries again.', 'Detect conflicts at file level instead of partition level.'],
  assessment: [
    { competency: 'predictive', prompt: 'Read at v1 reading [a]; v2 wrote [b]. Result?', options: ['committed 3', 'conflict with 2'], answer: 0, why: 'No overlap.' },
    { competency: 'conceptual', prompt: 'Why is optimistic concurrency a good fit for lakehouses?', answer: 'Writers mostly touch different partitions, so conflicts are rare and nobody waits for locks on slow object storage.', why: 'Low contention.' },
  ],
};
