import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Vote = 'yes' | 'no' | 'timeout';

export interface TwoPcInput {
  readonly votes: ReadonlyArray<{ readonly participant: string; readonly vote: Vote }>;
  /** True if the coordinator crashed after collecting votes but before sending any decision. */
  readonly coordinatorCrashed: boolean;
}

export interface TwoPcOutput {
  readonly decision: 'commit' | 'abort' | 'unknown';
  /** Participants stuck holding locks because they voted yes and never heard the decision. */
  readonly blocked: ReadonlyArray<string>;
}

export function solve(input: TwoPcInput, rec: Recorder): TwoPcOutput {
  if (input.votes.length === 0) throw new Error('A transaction needs at least one participant');
  for (const v of input.votes) rec.step(`${v.participant} votes ${v.vote}`, { participant: v.participant, vote: v.vote });
  const yes = input.votes.filter((v) => v.vote === 'yes').map((v) => v.participant);
  if (input.coordinatorCrashed) {
    rec.step(`Coordinator crashed before deciding: yes-voters [${yes.join(', ')}] cannot decide alone and stay blocked`, { blocked: yes });
    return { decision: 'unknown', blocked: yes };
  }
  const allYes = yes.length === input.votes.length;
  const decision = allYes ? 'commit' : 'abort';
  rec.step(allYes ? 'Every participant voted yes: COMMIT' : 'At least one no or timeout: ABORT', { decision });
  return { decision, blocked: [] };
}

export const p093: BankProblem<TwoPcInput, TwoPcOutput> = {
  id: 'sd-093',
  source: { number: 93, title: 'Decide a Two-Phase Commit Outcome', section: 'Distributed Transactions', topics: ['Two-Phase Commit', 'Distributed Transactions', 'Simulation'], difficulty: 'Easy', access: 'free' },
  credit: credit(93, 'Decide a Two-Phase Commit Outcome', 'Distributed Transactions'),
  statement:
    'In two-phase commit the coordinator asks every participant to prepare; each votes yes, no, or does not answer in time (timeout). The coordinator commits only if every vote is yes, otherwise aborts. ' +
    'If the coordinator crashes after the votes but before sending a decision, the outcome is unknown and every yes-voter is blocked. Return the decision and the blocked participants.',
  scenario: 'A money transfer debits an account in one database and credits another. Both must commit or neither may.',
  requirements: ['Unanimous yes → commit.', 'Any no or timeout → abort.', 'Crash before decision → unknown, yes-voters blocked.'],
  constraints: ['A participant that voted no may abort on its own; a yes-voter has promised to wait.'],
  input: '{ votes: [{ participant, vote }], coordinatorCrashed }',
  output: '{ decision, blocked[] }',
  concepts: ['atomic commitment', 'prepare/vote phase', 'blocking', 'coordinator as single point of failure'],
  prerequisites: ['Database transactions'],
  intuition: 'Everyone must say yes before anyone commits. But once you said yes you cannot change your mind — so if the coordinator vanishes you are stuck.',
  algorithm: ['Collect votes.', 'Crash before decision → unknown; yes-voters blocked.', 'Otherwise commit iff all yes.'],
  pseudocode: ['if crashed: return unknown, [p | vote(p) = yes]', 'return commit if all yes else abort'],
  solve,
  code: [
    { src: 'const yes = input.votes.filter((v) => v.vote === \'yes\').map((v) => v.participant);', what: 'The participants that promised to commit.', why: 'They are the ones who can no longer decide alone.', how: 'Filters yes votes.' },
    { src: 'if (input.coordinatorCrashed) {', what: 'The blocking case.', why: 'Only the coordinator knows whether every vote was yes.', how: 'No decision reached anyone.' },
    { src: 'const allYes = yes.length === input.votes.length;', what: 'Unanimity check.', why: 'One no or missing vote is enough to abort.', how: 'Compares counts.' },
    { src: "const decision = allYes ? 'commit' : 'abort';", what: 'The outcome.', why: 'Atomicity: all or nothing.', how: 'Timeouts count as no.', alternative: 'Three-phase commit (problem 95) avoids blocking under crash-only failures; consensus-based commit (Paxos Commit) tolerates coordinator loss.' },
  ],
  sample: { votes: [{ participant: 'accounts', vote: 'yes' }, { participant: 'ledger', vote: 'yes' }], coordinatorCrashed: false },
  cases: [
    { name: 'everyone says yes', kind: 'example', input: { votes: [{ participant: 'accounts', vote: 'yes' }, { participant: 'ledger', vote: 'yes' }], coordinatorCrashed: false }, expected: { decision: 'commit', blocked: [] }, why: 'Unanimous.' },
    { name: 'one participant too slow', kind: 'edge', input: { votes: [{ participant: 'a', vote: 'yes' }, { participant: 'b', vote: 'timeout' }], coordinatorCrashed: false }, expected: { decision: 'abort', blocked: [] }, why: 'Silence counts as no.' },
    { name: 'coordinator crashes', kind: 'failure', input: { votes: [{ participant: 'a', vote: 'yes' }, { participant: 'b', vote: 'yes' }, { participant: 'c', vote: 'no' }], coordinatorCrashed: true }, expected: { decision: 'unknown', blocked: ['a', 'b'] }, why: 'c can abort itself; a and b hold their locks until the coordinator returns.' },
  ],
  invalid: [{ name: 'no participants', input: { votes: [], coordinatorCrashed: false }, error: 'at least one participant', why: 'Nothing to commit.' }],
  failureScenarios: ['Coordinator crash blocks yes-voters, holding locks (the failure case).', 'A participant that votes yes and then loses its prepared state on restart breaks atomicity.'],
  alternatives: [
    { name: 'Saga with compensations', tradeoff: 'No blocking; intermediate states are visible.' },
    { name: 'Three-phase commit', tradeoff: 'Non-blocking under crashes; unsafe under partitions (problem 96).' },
  ],
  complexity: { time: 'O(participants)', space: 'O(participants)', note: 'Two message rounds: prepare, then decide.' },
  mistakes: ['Treating a timeout as yes.', 'Letting a yes-voter abort on its own.', 'Assuming 2PC is non-blocking.'],
  hints: ['When may the coordinator commit?', 'What did a yes-voter promise?', 'Who can still act if the coordinator disappears?'],
  practice: ['Add a "decision logged" flag: if the coordinator logged commit before crashing, what happens on restart?', 'Count messages for n participants.'],
  assessment: [
    { competency: 'predictive', prompt: 'Votes yes, yes, no; coordinator alive. Decision?', options: ['commit', 'abort', 'unknown'], answer: 1, why: 'One no aborts.' },
    { competency: 'conceptual', prompt: 'Why is 2PC called a blocking protocol?', answer: 'A participant that voted yes must wait for the coordinator’s decision and holds its locks until it arrives.', why: 'Coordinator failure.' },
  ],
};
