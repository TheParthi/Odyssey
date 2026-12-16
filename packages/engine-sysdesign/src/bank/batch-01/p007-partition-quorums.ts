import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface QuorumInput {
  /** Write quorum: replicas that must acknowledge a write. */
  readonly w: number;
  /** Read quorum: replicas that must answer a read. */
  readonly r: number;
  /** The partition: each inner list is a group of replicas that can still reach each other. */
  readonly groups: ReadonlyArray<ReadonlyArray<string>>;
}

export interface QuorumReport {
  readonly n: number;
  readonly groups: ReadonlyArray<{ readonly members: ReadonlyArray<string>; readonly canWrite: boolean; readonly canRead: boolean }>;
  /** R + W > N: every read quorum overlaps every write quorum. */
  readonly readsSeeLatestWrite: boolean;
  /** Two separate groups can both gather a write quorum: split-brain writes. */
  readonly conflictingWritesPossible: boolean;
}

export function solve(input: QuorumInput, rec: Recorder): QuorumReport {
  const all = input.groups.flat();
  if (new Set(all).size !== all.length) throw new Error('A replica appears in two groups');
  const n = all.length;
  if (n === 0) throw new Error('No replicas');
  const { w, r } = input;
  if (!Number.isInteger(w) || !Number.isInteger(r) || w < 1 || r < 1 || w > n || r > n) throw new Error(`W and R must be whole numbers from 1 to N (${String(n)})`);
  rec.step(`N = ${String(n)}, W = ${String(w)}, R = ${String(r)}: R + W = ${String(r + w)} ${r + w > n ? '>' : '≤'} N`, { n, w, r });
  const groups = input.groups.map((members) => {
    const g = { members, canWrite: members.length >= w, canRead: members.length >= r };
    rec.step(`Group {${members.join(', ')}} has ${String(members.length)}: writes ${g.canWrite ? 'yes' : 'no'}, reads ${g.canRead ? 'yes' : 'no'}`, g);
    return g;
  });
  const writers = groups.filter((g) => g.canWrite).length;
  const readsSeeLatestWrite = r + w > n;
  const conflictingWritesPossible = writers >= 2;
  rec.step(conflictingWritesPossible ? `${String(writers)} groups can write on their own: their writes can conflict (W ≤ N/2).` : 'At most one side can write.', { writers, readsSeeLatestWrite, conflictingWritesPossible });
  return { n, groups, readsSeeLatestWrite, conflictingWritesPossible };
}

const g = (...xs: string[]) => xs;

export const p007: BankProblem<QuorumInput, QuorumReport> = {
  id: 'sd-007',
  source: { number: 7, title: 'Simulate Partition Quorums', section: 'Core Concepts', topics: ['CAP Theorem', 'Quorums', 'Network Partitions'], difficulty: 'Medium', access: 'free' },
  credit: credit(7, 'Simulate Partition Quorums', 'Core Concepts'),
  statement:
    'N replicas use a write quorum W and a read quorum R. A network partition splits them into groups that can only talk inside their own group. ' +
    'For each group, say whether it can still complete writes and reads; then say whether quorums guarantee reads see the latest write (R + W > N), and whether two groups could both accept writes.',
  scenario: 'A five-node store loses the link between data centres, splitting 3 | 2. Which side keeps taking orders, which can still serve reads, and could both sides accept conflicting writes?',
  requirements: ['N is the total number of replicas listed.', 'A group can write if it has at least W members, and read if it has at least R.', 'Flag conflicting writes when two or more groups can write.', 'Refuse duplicate replicas and W or R outside 1..N.'],
  constraints: ['Groups are given; the exercise does not discover them.', 'Sloppy quorums and hinted handoff are out of scope.'],
  input: '{ w, r, groups: string[][] }',
  output: '{ n, groups: [{ members, canWrite, canRead }], readsSeeLatestWrite, conflictingWritesPossible }',
  concepts: ['quorum intersection', 'R + W > N', 'W > N/2 prevents split-brain writes', 'CAP: choosing availability or consistency during a partition'],
  prerequisites: ['Majority vs minority'],
  intuition: 'If every read set must share at least one replica with every write set, a read always touches someone who saw the latest write. If a write needs more than half, two sides can never both write.',
  algorithm: ['Count N.', 'For each group compare its size with W and R.', 'Check R + W > N.', 'Count groups able to write; two or more means conflicts.'],
  pseudocode: ['n = total replicas', 'for grp in groups: canWrite = |grp| >= W; canRead = |grp| >= R', 'overlap = R + W > n', 'split = count(canWrite) >= 2'],
  solve,
  code: [
    { src: "if (new Set(all).size !== all.length) throw new Error('A replica appears in two groups');", what: 'Checks the groups really partition the replicas.', why: 'A replica cannot be on both sides of a network split.', how: 'Distinct names must equal total names.' },
    { src: 'const g = { members, canWrite: members.length >= w, canRead: members.length >= r };', what: 'What each side can still do.', why: 'Quorum operations need enough replicas reachable from the coordinator’s side.', how: 'Compares the group size with each quorum.' },
    { src: 'const readsSeeLatestWrite = r + w > n;', what: 'The intersection condition.', why: 'Overlapping quorums mean a read set always includes at least one replica from the latest write set.', how: 'By counting: two sets of sizes R and W drawn from N must share a member when R + W > N.', alternative: 'R = 1, W = N gives fast reads but no writes during any failure; R = N, W = 1 the reverse.' },
    { src: 'const conflictingWritesPossible = writers >= 2;', what: 'Detects split-brain writes.', why: 'Two sides accepting writes independently diverge and must be reconciled later.', how: 'Happens only when W ≤ N/2 and the split leaves two big-enough groups.' },
  ],
  sample: { w: 3, r: 3, groups: [g('a', 'b', 'c'), g('d', 'e')] },
  cases: [
    { name: 'majority quorums, 3 | 2 split', kind: 'example', input: { w: 3, r: 3, groups: [g('a', 'b', 'c'), g('d', 'e')] }, expected: { n: 5, groups: [{ members: ['a', 'b', 'c'], canWrite: true, canRead: true }, { members: ['d', 'e'], canWrite: false, canRead: false }], readsSeeLatestWrite: true, conflictingWritesPossible: false }, why: 'Classic CP behaviour: the minority side stops.' },
    { name: 'fast reads, R = 1', kind: 'example', input: { w: 3, r: 1, groups: [g('a', 'b', 'c'), g('d', 'e')] }, expected: { n: 5, groups: [{ members: ['a', 'b', 'c'], canWrite: true, canRead: true }, { members: ['d', 'e'], canWrite: false, canRead: true }], readsSeeLatestWrite: false, conflictingWritesPossible: false }, why: 'The minority can still read, but may serve stale data: 1 + 3 is not > 5.' },
    { name: 'no partition', kind: 'edge', input: { w: 2, r: 2, groups: [g('a', 'b', 'c')] }, expected: { n: 3, groups: [{ members: ['a', 'b', 'c'], canWrite: true, canRead: true }], readsSeeLatestWrite: true, conflictingWritesPossible: false }, why: 'One group: everything works.' },
    { name: 'W too small: split brain', kind: 'failure', input: { w: 2, r: 2, groups: [g('a', 'b'), g('c', 'd')] }, expected: { n: 4, groups: [{ members: ['a', 'b'], canWrite: true, canRead: true }, { members: ['c', 'd'], canWrite: true, canRead: true }], readsSeeLatestWrite: false, conflictingWritesPossible: true }, why: 'W = N/2 lets both halves accept writes that will conflict.' },
  ],
  invalid: [
    { name: 'replica in both groups', input: { w: 1, r: 1, groups: [g('a', 'b'), g('b')] }, error: 'two groups', why: 'Not a partition.' },
    { name: 'W larger than N', input: { w: 4, r: 1, groups: [g('a', 'b', 'c')] }, error: 'from 1 to N', why: 'No write could ever complete.' },
  ],
  failureScenarios: [
    'A three-way split can leave no group with a majority: nothing can write anywhere (unavailability is the price of consistency).',
    'Even with R + W > N, concurrent writes and replicas that apply them in different orders need versioning to pick the latest — the overlap alone is not enough.',
  ],
  alternatives: [
    { name: 'Leader-based replication (Raft)', tradeoff: 'One leader orders writes; still needs a majority, but reads can be served by the leader without a read quorum.' },
    { name: 'Sloppy quorums with hinted handoff', tradeoff: 'Stay writable in a partition by borrowing other nodes; gives up the overlap guarantee.' },
  ],
  complexity: { time: 'O(N)', space: 'O(N)', note: 'One pass over replicas and groups.' },
  mistakes: ['Thinking R + W > N alone prevents split brain — that needs W > N/2.', 'Counting N from the largest group instead of all replicas.', 'Assuming a read quorum returns the latest value without version numbers.'],
  hints: ['Count N first.', 'Compare each group’s size with W, then with R.', 'Two sets of sizes R and W from N items: when must they share an item?'],
  practice: ['For N = 5 list every (R, W) pair that keeps reads fresh and prevents split brain.', 'Split 2 | 2 | 1 with W = 3: what can each side do?'],
  assessment: [
    { competency: 'predictive', prompt: 'N = 6, W = 3, split 3 | 3. Can both sides write?', options: ['Yes', 'No', 'Only if R > 3', 'Only the side with the leader'], answer: 0, why: 'Each side has 3 ≥ W, so both can write — W must exceed N/2.' },
    { competency: 'conceptual', prompt: 'Why does R + W > N guarantee overlap?', answer: 'If they did not overlap you would need R + W distinct replicas, more than the N that exist.', why: 'Pigeonhole argument.' },
  ],
};
