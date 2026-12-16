import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface OffsetInput {
  /** Committed position per partition: the next offset to read after a restart. */
  readonly committed: Readonly<Record<string, number>>;
  /** Offsets finished by worker threads, in completion order. */
  readonly processed: ReadonlyArray<{ readonly partition: string; readonly offset: number }>;
  /** Commit after every this many completions. */
  readonly commitEvery: number;
}

export interface OffsetOutput {
  readonly commits: ReadonlyArray<{ readonly at: number; readonly partition: string; readonly offset: number }>;
  readonly final: Readonly<Record<string, number>>;
  /** Finished records at or beyond the final committed position: re-delivered after a crash now. */
  readonly wouldReprocess: number;
}

export function solve(input: OffsetInput, rec: Recorder): OffsetOutput {
  if (!Number.isInteger(input.commitEvery) || input.commitEvery < 1) throw new Error('commitEvery must be ≥ 1');
  const committed = new Map(Object.entries(input.committed));
  const done = new Map<string, Set<number>>([...committed.keys()].map((p) => [p, new Set<number>()]));
  const commits: Array<{ at: number; partition: string; offset: number }> = [];
  input.processed.forEach((e, i) => {
    const set = done.get(e.partition);
    const base = committed.get(e.partition);
    if (set === undefined || base === undefined) throw new Error(`Unknown partition ${e.partition}`);
    if (e.offset >= base) set.add(e.offset);
    rec.step(`finished ${e.partition}@${String(e.offset)}${e.offset < base ? ' (already committed, ignored)' : ''}`, { partition: e.partition });
    if ((i + 1) % input.commitEvery !== 0) return;
    for (const p of [...committed.keys()].sort()) {
      let next = committed.get(p) ?? 0;
      const s = done.get(p) ?? new Set<number>();
      while (s.has(next)) { s.delete(next); next++; }
      if (next !== committed.get(p)) {
        committed.set(p, next);
        commits.push({ at: i, partition: p, offset: next });
        rec.step(`commit ${p} → ${String(next)} (contiguous prefix finished)`, { partition: p, next });
      }
    }
  });
  const wouldReprocess = [...done.values()].reduce((n, s) => n + s.size, 0);
  return { commits, final: Object.fromEntries([...committed].sort(([a], [b]) => (a < b ? -1 : 1))), wouldReprocess };
}

const ev = (partition: string, offset: number) => ({ partition, offset });

export const p041: BankProblem<OffsetInput, OffsetOutput> = {
  id: 'sd-041',
  source: { number: 41, title: 'Commit Contiguous Consumer Offsets', section: 'Communication Patterns', topics: ['Pub/Sub', 'Consumer Groups', 'Offsets'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(41, 'Commit Contiguous Consumer Offsets', 'Communication Patterns'),
  statement:
    'A consumer processes records from several partitions in parallel, so they finish out of order. Every `commitEvery` completions it commits, per partition, the next offset to read: one past the longest run of finished offsets starting at the current committed position. Offsets below the committed position are ignored. ' +
    'Return the commits made (partitions in name order), the final positions and how many finished records would be processed again if the consumer crashed now.',
  scenario: 'An order-processing consumer runs 8 worker threads on one partition. Record 41 is slow, 42–49 finish first. Committing 50 would lose 41 on a crash; committing 41 re-runs 42–49 instead.',
  requirements: ['Commit only contiguous prefixes.', 'Commit only when the position changes.', 'Unknown partitions are refused.'],
  constraints: ['Commits are synchronous and never fail.'],
  input: '{ committed, processed: [{ partition, offset }], commitEvery }',
  output: '{ commits[], final, wouldReprocess }',
  concepts: ['consumer offsets', 'at-least-once processing', 'out-of-order completion', 'commit frequency'],
  prerequisites: ['Problem 98 (outbox checkpoint)'],
  intuition: 'The committed offset promises “everything before this is done”. With parallel workers that promise can only move as far as the first unfinished record.',
  algorithm: ['Record finished offsets per partition.', 'At each commit point advance through the contiguous run.', 'Count finished-but-uncommitted records at the end.'],
  pseudocode: ['done[p].add(offset)', 'every k: while committed[p] in done[p]: committed[p] += 1'],
  solve,
  code: [
    { src: 'if (e.offset >= base) set.add(e.offset);', what: 'Records a finished offset.', why: 'Old offsets (re-deliveries) are already covered.', how: 'Ignores offsets below the committed position.' },
    { src: 'if ((i + 1) % input.commitEvery !== 0) return;', what: 'Commit cadence.', why: 'Committing after every record is costly; rarely means more replay after a crash.', how: 'Every k completions.' },
    { src: 'while (s.has(next)) { s.delete(next); next++; }', what: 'Advances over the contiguous run.', why: 'Never commit past an unfinished record.', how: 'Stops at the first gap.', alternative: 'Committing per-record acknowledgements (as some brokers allow) avoids replaying finished work.' },
    { src: 'const wouldReprocess = [...done.values()].reduce((n, s) => n + s.size, 0);', what: 'Duplicate work on a crash.', why: 'Handlers must be idempotent because this is rarely zero.', how: 'Finished but beyond the committed position.' },
  ],
  sample: { committed: { p0: 0, p1: 0 }, processed: [ev('p0', 0), ev('p0', 2), ev('p1', 0), ev('p0', 1), ev('p1', 1), ev('p0', 3)], commitEvery: 3 },
  cases: [
    { name: 'two partitions', kind: 'example', input: { committed: { p0: 0, p1: 0 }, processed: [ev('p0', 0), ev('p0', 2), ev('p1', 0), ev('p0', 1), ev('p1', 1), ev('p0', 3)], commitEvery: 3 }, expected: { commits: [{ at: 2, partition: 'p0', offset: 1 }, { at: 2, partition: 'p1', offset: 1 }, { at: 5, partition: 'p0', offset: 4 }, { at: 5, partition: 'p1', offset: 2 }], final: { p0: 4, p1: 2 }, wouldReprocess: 0 }, why: 'At the first commit p0 can only go to 1 because 1 is unfinished.' },
    { name: 'stale re-delivery', kind: 'edge', input: { committed: { p0: 5 }, processed: [ev('p0', 3), ev('p0', 5)], commitEvery: 2 }, expected: { commits: [{ at: 1, partition: 'p0', offset: 6 }], final: { p0: 6 }, wouldReprocess: 0 }, why: '3 is below the committed position.' },
    { name: 'crash before a commit', kind: 'failure', input: { committed: { p0: 0 }, processed: [ev('p0', 0), ev('p0', 1)], commitEvery: 3 }, expected: { commits: [], final: { p0: 0 }, wouldReprocess: 2 }, why: 'Both records will be processed again after a restart.' },
  ],
  invalid: [{ name: 'unknown partition', input: { committed: { p0: 0 }, processed: [ev('p9', 0)], commitEvery: 1 }, error: 'Unknown partition', why: 'Not assigned to this consumer.' }],
  failureScenarios: ['Crashing between commits replays finished records (the failure case).', 'Committing the highest finished offset loses unfinished earlier records.'],
  alternatives: [
    { name: 'Commit after every record', tradeoff: 'Minimal replay; much more broker load.' },
    { name: 'Process each partition sequentially', tradeoff: 'Simple commits; less parallelism.' },
  ],
  complexity: { time: 'O(records + partitions × commits)', space: 'O(in-flight offsets)', note: '' },
  mistakes: ['Committing max(finished) + 1.', 'Committing the last processed offset instead of the next to read.', 'Assuming exactly-once.'],
  hints: ['Which offsets are finished?', 'Where is the first gap?', 'What is the next offset to read?'],
  practice: ['Compute replay counts for commitEvery 1 and 6 on the example.', 'Add a slow record that never finishes.'],
  assessment: [
    { competency: 'predictive', prompt: 'Committed 10; finished 10, 11, 13. Commit?', options: ['12', '14', '11'], answer: 0, why: '12 is the next unfinished.' },
    { competency: 'conceptual', prompt: 'Why must consumers be idempotent with this scheme?', answer: 'Records finished after the last commit are delivered and processed again after a crash.', why: 'At-least-once.' },
  ],
};
