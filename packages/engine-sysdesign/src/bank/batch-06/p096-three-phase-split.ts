import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type ParticipantState = 'waiting' | 'prepared' | 'committed' | 'aborted';

export interface SplitInput {
  /** Participant states on each side of a network partition when the coordinator vanished. */
  readonly sides: ReadonlyArray<ReadonlyArray<ParticipantState>>;
}

export interface SplitOutput {
  readonly decisions: ReadonlyArray<'commit' | 'abort'>;
  readonly split: boolean;
}

const KNOWN: ReadonlyArray<string> = ['waiting', 'prepared', 'committed', 'aborted'];

export function solve(input: SplitInput, rec: Recorder): SplitOutput {
  if (input.sides.length === 0) throw new Error('At least one side is needed');
  const decisions = input.sides.map((side, i) => {
    if (side.length === 0) throw new Error(`Side ${String(i)} has no participants`);
    for (const s of side) if (!KNOWN.includes(s)) throw new Error(`Unknown state ${s}`);
    if (side.includes('committed') && side.includes('aborted')) throw new Error(`Side ${String(i)} already holds both outcomes`);
    const d: 'commit' | 'abort' = side.includes('committed') ? 'commit' : side.includes('aborted') ? 'abort' : side.includes('prepared') ? 'commit' : 'abort';
    rec.step(`Side ${String(i)} [${side.join(', ')}] runs the termination rule → ${d}`, { side: i, d });
    return d;
  });
  const split = new Set(decisions).size > 1;
  rec.step(split ? 'The sides decided differently: atomicity is broken' : 'All sides agree', { split });
  return { decisions, split };
}

export const p096: BankProblem<SplitInput, SplitOutput> = {
  id: 'sd-096',
  source: { number: 96, title: 'Detect a Three-Phase Commit Split Decision', section: 'Distributed Transactions', topics: ['Three-Phase Commit', 'Distributed Transactions', 'Network Partitions', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(96, 'Detect a Three-Phase Commit Split Decision', 'Distributed Transactions'),
  statement:
    'The coordinator of a three-phase commit disappears and the network splits the participants into sides. Each side elects a new coordinator that applies the termination rule to the states it can see: any committed → commit; else any aborted → abort; else any prepared → commit; else abort. ' +
    'Return each side’s decision and whether the sides disagree (a split decision).',
  scenario: 'Three-phase commit claims to be non-blocking. That holds when nodes only crash — but a partition can make two halves finish the same transaction in opposite ways.',
  requirements: ['Apply the rule per side using only that side’s states.', 'Refuse a side that already shows both outcomes.', 'split = decisions differ.'],
  constraints: ['Participants in a side can all talk to each other.'],
  input: '{ sides: state[][] }',
  output: '{ decisions[], split }',
  concepts: ['3PC termination protocol', 'partitions vs crashes', 'why consensus needs majorities', 'FLP-style limits'],
  prerequisites: ['Problem 95', 'Problem 83'],
  intuition: 'One side saw a pre-commit and concludes "everyone voted yes, commit". The other never saw it and concludes "abort is safe". Both are right locally and wrong together.',
  algorithm: ['For each side apply the rule.', 'Compare decisions.'],
  pseudocode: ['d(side) = commit if committed∈side else abort if aborted∈side else commit if prepared∈side else abort', 'split = |{d(side)}| > 1'],
  solve,
  code: [
    { src: "if (side.includes('committed') && side.includes('aborted')) throw new Error", what: 'Rejects an impossible side.', why: 'If both outcomes exist the damage is already done.', how: 'Checked before deciding.' },
    { src: "const d: 'commit' | 'abort' = side.includes('committed') ? 'commit'", what: 'The termination rule.', why: 'A known outcome must be respected first; otherwise prepared implies all voted yes.', how: 'Checks in priority order.' },
    { src: 'const split = new Set(decisions).size > 1;', what: 'Detects disagreement.', why: 'Atomic commit requires one outcome everywhere.', how: 'More than one distinct decision.', alternative: 'Requiring a majority side to decide (as Paxos Commit does) prevents the split, at the cost of blocking the minority.' },
    { src: 'return { decisions, split };', what: 'The verdict per side.', why: 'Shows which side would need manual repair.', how: 'Index matches input.' },
  ],
  sample: { sides: [['prepared', 'waiting'], ['waiting', 'waiting']] },
  cases: [
    { name: 'pre-commit reached one side only', kind: 'failure', input: { sides: [['prepared', 'waiting'], ['waiting', 'waiting']] }, expected: { decisions: ['commit', 'abort'], split: true }, why: 'Exactly the partition flaw of 3PC.' },
    { name: 'both sides saw pre-commit', kind: 'example', input: { sides: [['prepared'], ['prepared', 'prepared']] }, expected: { decisions: ['commit', 'commit'], split: false }, why: 'Both commit.' },
    { name: 'no partition', kind: 'edge', input: { sides: [['waiting', 'aborted', 'waiting']] }, expected: { decisions: ['abort'], split: false }, why: 'One side cannot split.' },
  ],
  invalid: [{ name: 'empty side', input: { sides: [[]] }, error: 'no participants', why: 'Nobody to decide.' }],
  failureScenarios: ['A partition during the pre-commit round causes a split (the failure case).', 'Healing the partition reveals data committed on some participants and rolled back on others.'],
  alternatives: [
    { name: 'Majority-based commit', tradeoff: 'Never splits; minority sides block.' },
    { name: '2PC', tradeoff: 'Blocks instead of splitting.' },
  ],
  complexity: { time: 'O(participants)', space: 'O(sides)', note: '' },
  mistakes: ['Believing 3PC is safe under partitions.', 'Letting "prepared" outrank a seen abort.', 'Deciding per participant instead of per side.'],
  hints: ['What does each side see?', 'What does the rule say for each?', 'Do they agree?'],
  practice: ['Find the smallest partition that causes a split with 3 participants.', 'Change the rule so a side decides only if it holds a majority.'],
  assessment: [
    { competency: 'predictive', prompt: 'Sides [waiting], [aborted, prepared]. Decisions?', options: ['abort, abort', 'abort, commit', 'commit, commit'], answer: 0, why: 'Aborted outranks prepared on side 2.' },
    { competency: 'conceptual', prompt: 'Why is 3PC non-blocking but not partition-safe?', answer: 'Its timeouts let each side decide alone, which is safe when others have crashed but not when they are alive on the other side of a partition.', why: 'Crash vs partition.' },
  ],
};
