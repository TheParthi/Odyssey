import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type ThreePcState = 'init' | 'waiting' | 'prepared' | 'committed' | 'aborted';
export type ThreePcMsg = 'canCommit' | 'preCommit' | 'doCommit' | 'abort' | 'timeout';

export interface ThreePcInput {
  /** How this participant votes when asked canCommit. */
  readonly vote: 'yes' | 'no';
  readonly messages: ReadonlyArray<ThreePcMsg>;
}

export interface ThreePcOutput {
  readonly final: ThreePcState;
  readonly history: ReadonlyArray<ThreePcState>;
}

export function solve(input: ThreePcInput, rec: Recorder): ThreePcOutput {
  let s: ThreePcState = 'init';
  const history: ThreePcState[] = [s];
  for (const m of input.messages) {
    if (s === 'committed' || s === 'aborted') {
      rec.step(`${m} after the final state ${s}: ignored (duplicate or late)`, { s });
      continue;
    }
    let next: ThreePcState;
    if (m === 'abort') next = 'aborted';
    else if (m === 'timeout') next = s === 'prepared' ? 'committed' : 'aborted';
    else if (s === 'init' && m === 'canCommit') next = input.vote === 'yes' ? 'waiting' : 'aborted';
    else if (s === 'waiting' && m === 'preCommit') next = 'prepared';
    else if (s === 'prepared' && m === 'doCommit') next = 'committed';
    else throw new Error(`Unexpected ${m} in state ${s}`);
    rec.step(`${s} --${m}--> ${next}`, { from: s, m, to: next });
    s = next;
    history.push(s);
  }
  return { final: s, history };
}

export const p095: BankProblem<ThreePcInput, ThreePcOutput> = {
  id: 'sd-095',
  source: { number: 95, title: 'Simulate a Three-Phase Commit Participant', section: 'Distributed Transactions', topics: ['Three-Phase Commit', 'Distributed Transactions', 'State Machine', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(95, 'Simulate a Three-Phase Commit Participant', 'Distributed Transactions'),
  statement:
    'Model one three-phase commit participant as a state machine: init --canCommit--> waiting (vote yes) or aborted (vote no); waiting --preCommit--> prepared; prepared --doCommit--> committed. abort moves any non-final state to aborted. ' +
    'A timeout aborts from init or waiting but COMMITS from prepared. Messages after a final state are ignored; any other message is an error. Return the final state and the state history.',
  scenario: 'Three-phase commit adds a "pre-commit" round so that a participant who has seen it knows everyone voted yes — and can finish on its own if the coordinator dies.',
  requirements: ['Exact transitions above.', 'Timeout rule depends on the state.', 'Late messages after final states are ignored.'],
  constraints: ['One participant; the coordinator is not modelled.'],
  input: '{ vote, messages[] }',
  output: '{ final, history[] }',
  concepts: ['state machines', 'pre-commit', 'non-blocking commit under crash failures', 'timeouts as decisions'],
  prerequisites: ['Problem 93 (2PC)'],
  intuition: 'Reaching "prepared" means every participant voted yes, so on silence a prepared participant can safely commit.',
  algorithm: ['Start in init.', 'Apply each message by the transition table.', 'Ignore messages after commit or abort.'],
  pseudocode: ['for m in messages:', '  if final(s): continue', '  s = table[s][m] or error'],
  solve,
  code: [
    { src: "if (s === 'committed' || s === 'aborted') {", what: 'Final states absorb messages.', why: 'Retries and duplicates must not change a decided outcome.', how: 'Logged and skipped.' },
    { src: "else if (m === 'timeout') next = s === 'prepared' ? 'committed' : 'aborted';", what: 'The 3PC timeout rule.', why: 'Prepared implies everyone voted yes; before that nobody may have committed.', how: 'State-dependent.', alternative: 'In 2PC a yes-voter on timeout can do neither and blocks.' },
    { src: "next = input.vote === 'yes' ? 'waiting' : 'aborted';", what: 'Applies the participant’s vote.', why: 'A no ends the transaction for everyone.', how: 'From init only.' },
    { src: 'else throw new Error(`Unexpected ${m} in state ${s}`);', what: 'Rejects impossible sequences.', why: 'e.g. preCommit before canCommit means a protocol bug.', how: 'Anything not in the table.' },
  ],
  sample: { vote: 'yes', messages: ['canCommit', 'preCommit', 'doCommit'] },
  cases: [
    { name: 'happy path', kind: 'example', input: { vote: 'yes', messages: ['canCommit', 'preCommit', 'doCommit'] }, expected: { final: 'committed', history: ['init', 'waiting', 'prepared', 'committed'] }, why: 'Three rounds.' },
    { name: 'coordinator dies after preCommit', kind: 'edge', input: { vote: 'yes', messages: ['canCommit', 'preCommit', 'timeout', 'doCommit'] }, expected: { final: 'committed', history: ['init', 'waiting', 'prepared', 'committed'] }, why: 'Prepared + timeout = commit; the late doCommit is ignored.' },
    { name: 'coordinator dies before preCommit', kind: 'failure', input: { vote: 'yes', messages: ['canCommit', 'timeout'] }, expected: { final: 'aborted', history: ['init', 'waiting', 'aborted'] }, why: 'Nobody can have committed yet, so abort is safe.' },
    { name: 'participant votes no', kind: 'edge', input: { vote: 'no', messages: ['canCommit', 'preCommit', 'doCommit'] }, expected: { final: 'aborted', history: ['init', 'aborted'] }, why: 'A no vote aborts at once; the later preCommit and doCommit arrive after a final state and are ignored.' },
  ],
  invalid: [{ name: 'preCommit before canCommit', input: { vote: 'yes', messages: ['preCommit'] }, error: 'Unexpected preCommit', why: 'Protocol violation.' }],
  failureScenarios: ['Under a network partition one side times out in prepared (commits) while the other times out in waiting (aborts) — problem 96.', 'Clock-based timeouts that are too short abort healthy transactions.'],
  alternatives: [
    { name: 'Two-phase commit', tradeoff: 'One fewer round; blocks on coordinator crash.' },
    { name: 'Consensus-based commit', tradeoff: 'Safe under partitions; needs a majority.' },
  ],
  complexity: { time: 'O(messages)', space: 'O(messages)', note: '' },
  mistakes: ['Aborting on timeout in prepared.', 'Committing on timeout in waiting.', 'Letting a late abort undo a commit.'],
  hints: ['What does reaching prepared prove?', 'What can a waiting participant know?', 'What happens after a final state?'],
  practice: ['Draw the full transition table.', 'Add a "recover" message that replays history from a log.'],
  assessment: [
    { competency: 'predictive', prompt: 'canCommit (vote yes), preCommit, timeout. Final?', options: ['committed', 'aborted', 'prepared'], answer: 0, why: 'Timeout in prepared commits.' },
    { competency: 'conceptual', prompt: 'Why may a prepared participant commit on timeout?', answer: 'It only reaches prepared after every participant voted yes, so committing cannot contradict any vote.', why: 'Pre-commit knowledge.' },
  ],
};
