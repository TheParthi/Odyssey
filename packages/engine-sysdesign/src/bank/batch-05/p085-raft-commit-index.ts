import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RaftCommitInput {
  readonly currentTerm: number;
  readonly commitIndex: number;
  /** Term of each log entry, entry 1 first. The leader's last index is terms.length. */
  readonly terms: ReadonlyArray<number>;
  /** Highest index known to be replicated on each follower. */
  readonly followerMatch: ReadonlyArray<number>;
}

export interface RaftCommitOutput {
  readonly commitIndex: number;
  /** The highest index stored on a majority of servers (leader included). */
  readonly majorityMatch: number;
}

export function solve(input: RaftCommitInput, rec: Recorder): RaftCommitOutput {
  const last = input.terms.length;
  const match = [last, ...input.followerMatch];
  for (const m of input.followerMatch) if (!Number.isInteger(m) || m < 0 || m > last) throw new Error(`matchIndex ${String(m)} must be between 0 and ${String(last)}`);
  if (!Number.isInteger(input.commitIndex) || input.commitIndex < 0 || input.commitIndex > last) throw new Error('commitIndex must be within the log');
  const sorted = [...match].sort((a, b) => b - a);
  const majorityMatch = sorted[Math.floor(match.length / 2)] ?? 0;
  rec.step(`Match indexes (leader first) [${match.join(', ')}]; sorted [${sorted.join(', ')}]; a majority holds up to ${String(majorityMatch)}`, { majorityMatch });
  for (let n = last; n > input.commitIndex; n--) {
    const count = match.filter((m) => m >= n).length;
    const term = input.terms[n - 1];
    const majority = count * 2 > match.length;
    rec.step(`Index ${String(n)}: on ${String(count)} of ${String(match.length)} servers, term ${String(term)} — ${majority && term === input.currentTerm ? 'commit' : majority ? 'majority, but from an older term: cannot commit by counting' : 'no majority'}`, { n, count, term });
    if (majority && term === input.currentTerm) return { commitIndex: n, majorityMatch };
  }
  return { commitIndex: input.commitIndex, majorityMatch };
}

export const p085: BankProblem<RaftCommitInput, RaftCommitOutput> = {
  id: 'sd-085',
  source: { number: 85, title: 'Calculate the Raft Commit Index', section: 'Distributed System Concepts', topics: ['Raft', 'Consensus', 'Replicated Logs'], difficulty: 'Medium', access: 'free' },
  credit: credit(85, 'Calculate the Raft Commit Index', 'Distributed System Concepts'),
  statement:
    'A Raft leader knows its own log (the term of each entry) and, for each follower, the highest index replicated there. Find the largest index N above the current commitIndex such that a majority of servers (leader included) hold N and entry N is from the current term. ' +
    'If none exists the commit index stays. Also report the highest index held by a majority.',
  scenario: 'A 5-server Raft cluster replicates a configuration store. The leader must decide when a write is safe to apply and acknowledge to the client.',
  requirements: ['Majority counted over all servers.', 'Only current-term entries are committed by counting; earlier ones commit with them.', 'commitIndex never decreases.'],
  constraints: ['The leader’s own match index is its last log index.'],
  input: '{ currentTerm, commitIndex, terms[], followerMatch[] }',
  output: '{ commitIndex, majorityMatch }',
  concepts: ['replicated logs', 'majority replication', 'the current-term commit rule', 'log matching'],
  prerequisites: ['Problem 83 (majorities)', 'Problem 84 (quorums)'],
  intuition: 'Sort the match indexes: the middle one is stored on a majority. But an old-term entry can still be overwritten by a future leader unless a current-term entry after it is committed.',
  algorithm: ['match = [leader last, …followers].', 'majorityMatch = sorted descending at position ⌊n/2⌋.', 'From the last index down: the first with a majority and the current term becomes commitIndex.'],
  pseudocode: ['for N from last down to commitIndex+1:', '  if count(match >= N) > n/2 and term[N] == currentTerm: return N', 'return commitIndex'],
  solve,
  code: [
    { src: 'const match = [last, ...input.followerMatch];', what: 'Includes the leader.', why: 'The leader’s copy counts towards the majority.', how: 'Its match index is its last entry.' },
    { src: 'const majorityMatch = sorted[Math.floor(match.length / 2)] ?? 0;', what: 'Highest index on a majority.', why: 'A quick upper bound for the commit index.', how: 'Sorted descending; position ⌊n/2⌋ is held by ⌊n/2⌋ + 1 servers.' },
    { src: 'const majority = count * 2 > match.length;', what: 'The majority test for index N.', why: 'A majority copy survives any minority failure and every future leader will have it.', how: 'Strictly more than half.' },
    { src: 'if (majority && term === input.currentTerm) return { commitIndex: n, majorityMatch };', what: 'Raft’s commit rule.', why: 'Counting replicas of an older-term entry is unsafe: a later leader may overwrite it (the Figure 8 scenario in the Raft paper).', how: 'Highest qualifying N wins; earlier entries commit implicitly.', alternative: 'Multi-Paxos commits each slot independently by ballot instead.' },
  ],
  sample: { currentTerm: 3, commitIndex: 2, terms: [1, 1, 2, 2, 3, 3, 3], followerMatch: [7, 5, 5, 3] },
  cases: [
    { name: 'five servers advance', kind: 'example', input: { currentTerm: 3, commitIndex: 2, terms: [1, 1, 2, 2, 3, 3, 3], followerMatch: [7, 5, 5, 3] }, expected: { commitIndex: 5, majorityMatch: 5 }, why: 'Index 5 is on 4 of 5 and from term 3.' },
    { name: 'old-term entry on a majority', kind: 'failure', input: { currentTerm: 3, commitIndex: 2, terms: [1, 2, 2, 2, 3], followerMatch: [4, 2] }, expected: { commitIndex: 2, majorityMatch: 4 }, why: 'Index 4 is on a majority but from term 2; counting cannot commit it until a term-3 entry reaches a majority.' },
    { name: 'commit index never goes back', kind: 'edge', input: { currentTerm: 3, commitIndex: 6, terms: [3, 3, 3, 3, 3, 3, 3], followerMatch: [7, 5, 5, 3] }, expected: { commitIndex: 6, majorityMatch: 5 }, why: 'Only index 7 is above 6, and it is on 2 of 5.' },
  ],
  invalid: [{ name: 'follower ahead of the leader', input: { currentTerm: 1, commitIndex: 0, terms: [1], followerMatch: [3] }, error: 'must be between', why: 'A follower cannot hold entries the leader lacks.' }],
  failureScenarios: ['Committing an old-term entry by counting can lose an acknowledged write after a leader change (the failure case).', 'A slow follower holds back nothing as long as a majority keeps up — but two slow followers in five do.'],
  alternatives: [
    { name: 'Wait for all replicas', tradeoff: 'Simpler reasoning; one slow server stalls every write.' },
    { name: 'Multi-Paxos', tradeoff: 'Similar majority rule per slot; harder to implement fully.' },
  ],
  complexity: { time: 'O(log length × servers)', space: 'O(servers)', note: 'Only indexes above commitIndex are examined.' },
  mistakes: ['Forgetting to count the leader.', 'Committing old-term entries by counting.', 'Letting commitIndex decrease.'],
  hints: ['Which index is on a majority?', 'Whose term is that entry from?', 'What if it is from an older term?'],
  practice: ['3 servers, terms [1, 2, 3], followers [3, 1], currentTerm 3, commit 0: compute.', 'Read the Raft paper’s Figure 8 and replay it.'],
  assessment: [
    { competency: 'predictive', prompt: 'Match indexes (leader first) 9, 8, 6, 6, 2. Highest index on a majority?', options: ['6', '8', '2'], answer: 0, why: 'Sorted 9, 8, 6, 6, 2; position 2 is 6.' },
    { competency: 'conceptual', prompt: 'Why does Raft only commit current-term entries by counting?', answer: 'An older-term entry on a majority can still be overwritten by a later leader that lacks it; a current-term entry on a majority prevents that.', why: 'Leader completeness.' },
  ],
};
