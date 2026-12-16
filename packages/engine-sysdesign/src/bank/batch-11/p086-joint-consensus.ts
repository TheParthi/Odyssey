import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface JointInput {
  readonly old: ReadonlyArray<string>;
  /** The new configuration while in joint consensus, or null when not changing. */
  readonly next: ReadonlyArray<string> | null;
  readonly votes: ReadonlyArray<string>;
}

export interface JointOutput { readonly oldVotes: number; readonly newVotes: number | null; readonly quorum: boolean }

export function solve(input: JointInput, rec: Recorder): JointOutput {
  if (input.old.length === 0) throw new Error('The old configuration needs at least one server');
  if (new Set(input.votes).size !== input.votes.length) throw new Error('Each server votes at most once');
  const count = (cfg: ReadonlyArray<string>): number => input.votes.filter((v) => cfg.includes(v)).length;
  const majority = (cfg: ReadonlyArray<string>): boolean => count(cfg) > cfg.length / 2;
  const oldVotes = count(input.old);
  rec.step(`old config: ${String(oldVotes)}/${String(input.old.length)} → ${majority(input.old) ? 'majority' : 'no majority'}`, { oldVotes });
  if (input.next === null) return { oldVotes, newVotes: null, quorum: majority(input.old) };
  const newVotes = count(input.next);
  rec.step(`new config: ${String(newVotes)}/${String(input.next.length)} → ${majority(input.next) ? 'majority' : 'no majority'}`, { newVotes });
  return { oldVotes, newVotes, quorum: majority(input.old) && majority(input.next) };
}

export const p086: BankProblem<JointInput, JointOutput> = {
  id: 'sd-086',
  source: { number: 86, title: 'Check a Raft Joint-Consensus Quorum', section: 'Distributed System Concepts', topics: ['Raft', 'Joint Consensus', 'Quorums'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(86, 'Check a Raft Joint-Consensus Quorum', 'Distributed System Concepts'),
  statement:
    'While a Raft cluster changes membership it passes through a joint configuration C(old,new): any election or commit then needs a majority of the old servers AND, separately, a majority of the new servers. Given both configurations (next = null outside a change) and the servers that voted, report the vote counts in each and whether a quorum exists. ' +
    'Votes from servers in neither configuration do not count; a server in both counts in both.',
  scenario: 'An operator replaces three servers with three new ones. If either side could decide alone, the old and new groups could each elect their own leader at the same time.',
  requirements: ['Separate strict majorities.', 'Overlap servers count in both.', 'Duplicate votes refused.'],
  constraints: ['Majority means more than half.'],
  input: '{ old, next | null, votes }',
  output: '{ oldVotes, newVotes, quorum }',
  concepts: ['membership change', 'joint consensus', 'overlapping quorums', 'split brain'],
  prerequisites: ['Problem 85 (Raft commit index)', 'Problem 84 (quorum reads)'],
  intuition: 'Any two majorities of the same group overlap, which is what stops two leaders. During a change, requiring majorities of both groups keeps that overlap with whatever either side alone might decide.',
  algorithm: ['Count votes inside each configuration.', 'Quorum = majority of old ∧ (no change ∨ majority of new).'],
  pseudocode: ['o = |votes ∩ old|; n = |votes ∩ new|', 'quorum = o > |old|/2 and (new is null or n > |new|/2)'],
  solve,
  code: [
    { src: 'const count = (cfg: ReadonlyArray<string>): number => input.votes.filter((v) => cfg.includes(v)).length;', what: 'Votes inside one configuration.', why: 'Outsiders cannot help reach a quorum.', how: 'Filter by membership.' },
    { src: 'const majority = (cfg: ReadonlyArray<string>): boolean => count(cfg) > cfg.length / 2;', what: 'Strict majority.', why: 'Two strict majorities of one set always share a server.', how: 'More than half.' },
    { src: 'if (input.next === null) return { oldVotes, newVotes: null, quorum: majority(input.old) };', what: 'Normal operation.', why: 'Only one configuration exists.', how: 'Old majority suffices.' },
    { src: 'return { oldVotes, newVotes, quorum: majority(input.old) && majority(input.next) };', what: 'Joint rule.', why: 'Prevents the old and new groups from deciding independently.', how: 'Both majorities required.', alternative: 'Single-server changes (one add or remove at a time) avoid joint consensus because consecutive majorities always overlap.' },
  ],
  sample: { old: ['a', 'b', 'c'], next: ['c', 'd', 'e'], votes: ['a', 'c', 'd'] },
  cases: [
    { name: 'both majorities', kind: 'example', input: { old: ['a', 'b', 'c'], next: ['c', 'd', 'e'], votes: ['a', 'c', 'd'] }, expected: { oldVotes: 2, newVotes: 2, quorum: true }, why: 'c counts on both sides.' },
    { name: 'old side only', kind: 'example', input: { old: ['a', 'b', 'c'], next: ['c', 'd', 'e'], votes: ['a', 'b', 'd'] }, expected: { oldVotes: 2, newVotes: 1, quorum: false }, why: 'The new side lacks a majority.' },
    { name: 'no change in progress', kind: 'edge', input: { old: ['a', 'b', 'c'], next: null, votes: ['a', 'b'] }, expected: { oldVotes: 2, newVotes: null, quorum: true }, why: 'Plain majority.' },
    { name: 'new servers alone', kind: 'failure', input: { old: ['a', 'b', 'c'], next: ['c', 'd', 'e'], votes: ['c', 'd', 'e'] }, expected: { oldVotes: 1, newVotes: 3, quorum: false }, why: 'If this were enough, a and b could simultaneously elect another leader in the old configuration.' },
  ],
  invalid: [{ name: 'duplicate vote', input: { old: ['a', 'b', 'c'], next: null, votes: ['a', 'a'] }, error: 'at most once', why: 'One server, one vote.' }],
  failureScenarios: ['Switching configurations directly lets disjoint majorities elect two leaders (the failure case).', 'A new configuration whose servers are still catching up stalls commits.'],
  alternatives: [
    { name: 'One-server-at-a-time changes', tradeoff: 'Simpler; slower for large changes.' },
    { name: 'External coordinator', tradeoff: 'Simple cluster logic; new single point of failure.' },
  ],
  complexity: { time: 'O(votes × config)', space: 'O(1)', note: '' },
  mistakes: ['Counting the union instead of each configuration.', 'Using ≥ half instead of > half.', 'Counting outsiders.'],
  hints: ['How many votes land in the old group?', 'In the new group?', 'Are both majorities?'],
  practice: ['Find the smallest vote set that reaches quorum in the sample.', 'Show why removing two of five servers at once is unsafe.'],
  assessment: [
    { competency: 'predictive', prompt: 'old [a,b], new [b,c]. votes [b]. Quorum?', options: ['no', 'yes'], answer: 0, why: '1 of 2 is not more than half on either side.' },
    { competency: 'conceptual', prompt: 'Why does joint consensus need both majorities?', answer: 'So that no decision can be made by the old or new group alone, preventing two leaders during the transition.', why: 'Overlap.' },
  ],
};
