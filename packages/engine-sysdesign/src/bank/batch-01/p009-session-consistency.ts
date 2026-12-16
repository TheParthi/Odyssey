import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** One operation in the order the system served it. Versions grow with each write to a key. */
export interface Op {
  readonly session: string;
  readonly type: 'write' | 'read';
  readonly key: string;
  /** For a write: the version it created. For a read: the version it returned. */
  readonly version: number;
}

export type Rule = 'read-your-writes' | 'monotonic-reads';

export interface Violation {
  /** Position of the offending read in the history, from 0. */
  readonly index: number;
  readonly session: string;
  readonly key: string;
  readonly rule: Rule;
  readonly saw: number;
  readonly required: number;
}

export function solve(history: ReadonlyArray<Op>, rec: Recorder): ReadonlyArray<Violation> {
  const wrote = new Map<string, number>();
  const read = new Map<string, number>();
  const violations: Violation[] = [];
  history.forEach((op, index) => {
    if (!Number.isInteger(op.version) || op.version < 0) throw new Error(`Operation ${String(index)}: version must be a whole number ≥ 0`);
    const slot = `${op.session}\u0000${op.key}`;
    if (op.type === 'write') {
      wrote.set(slot, Math.max(wrote.get(slot) ?? 0, op.version));
      rec.step(`#${String(index)} ${op.session} writes ${op.key} v${String(op.version)}`, { index, session: op.session, key: op.key, wrote: wrote.get(slot) ?? 0 });
      return;
    }
    const mustSeeOwn = wrote.get(slot) ?? 0;
    const mustNotGoBack = read.get(slot) ?? 0;
    if (op.version < mustSeeOwn) violations.push({ index, session: op.session, key: op.key, rule: 'read-your-writes', saw: op.version, required: mustSeeOwn });
    if (op.version < mustNotGoBack) violations.push({ index, session: op.session, key: op.key, rule: 'monotonic-reads', saw: op.version, required: mustNotGoBack });
    read.set(slot, Math.max(mustNotGoBack, op.version));
    rec.step(`#${String(index)} ${op.session} reads ${op.key} v${String(op.version)} (needs ≥ v${String(mustSeeOwn)} own write, ≥ v${String(mustNotGoBack)} previous read)`, { index, saw: op.version, mustSeeOwn, mustNotGoBack, violations: violations.length });
  });
  return violations;
}

const w = (session: string, key: string, version: number): Op => ({ session, type: 'write', key, version });
const r = (session: string, key: string, version: number): Op => ({ session, type: 'read', key, version });

export const p009: BankProblem<ReadonlyArray<Op>, ReadonlyArray<Violation>> = {
  id: 'sd-009',
  source: { number: 9, title: 'Validate Session Consistency', section: 'Core Concepts', topics: ['Consistency Models', 'Distributed Systems', 'Hash Map'], difficulty: 'Medium', access: 'free' },
  credit: credit(9, 'Validate Session Consistency', 'Core Concepts'),
  statement:
    'Given a history of reads and writes from several client sessions — each write creating a version of a key, each read returning one — find every read that breaks a session guarantee: ' +
    'read-your-writes (a session must see at least the latest version it wrote) and monotonic reads (a session must never see an older version than it already saw). Report them in history order.',
  scenario: 'Users complain that after editing their profile the old name sometimes comes back on refresh. The load balancer spreads reads across replicas with different lag. A log of versions per request is available; which requests broke which promise?',
  requirements: ['Track guarantees per (session, key).', 'A read can break both rules; report each.', 'Other sessions’ writes impose nothing on this session.', 'Refuse negative or fractional versions.'],
  constraints: ['The history is in the order the operations completed.', 'Versions of one key increase with each write.'],
  input: 'Op[]: { session, type: write | read, key, version }',
  output: 'Violation[]: { index, session, key, rule, saw, required }',
  concepts: ['session guarantees', 'read-your-writes', 'monotonic reads', 'replication lag', 'sticky sessions'],
  prerequisites: ['Hash maps', 'Problem 7 (quorums) for why replicas disagree'],
  intuition: 'Each session carries two high-water marks per key: the newest version it wrote and the newest it has seen. Any read below either mark is a broken promise.',
  algorithm: ['Keep two maps keyed by (session, key): newest written, newest read.', 'On a write, raise the written mark.', 'On a read, compare the version with both marks; record violations.', 'Then raise the read mark.'],
  pseudocode: ['for i, op in history:', '  if write: wrote[s,k] = max(wrote[s,k], v)', '  else:', '    if v < wrote[s,k]: violation(read-your-writes)', '    if v < read[s,k]: violation(monotonic-reads)', '    read[s,k] = max(read[s,k], v)'],
  solve,
  code: [
    { src: 'const slot = `${op.session}\\u0000${op.key}`;', what: 'A map key for the pair (session, key).', why: 'Guarantees are per session and per key.', how: 'Joins them with a character no name contains, so ("a", "bc") and ("ab", "c") cannot collide.', alternative: 'Nested maps (session → key → version): no separator needed, more code.' },
    { src: 'wrote.set(slot, Math.max(wrote.get(slot) ?? 0, op.version));', what: 'Raises the "must see my own write" mark.', why: 'Later reads in this session must not show anything older.', how: '`max` keeps the mark from going down if writes are logged out of order.' },
    { src: "if (op.version < mustSeeOwn) violations.push({ index, session: op.session, key: op.key, rule: 'read-your-writes', saw: op.version, required: mustSeeOwn });", what: 'Detects a read that missed the session’s own write.', why: 'This is the "my edit disappeared" bug.', how: 'Strictly older than the written mark.' },
    { src: "if (op.version < mustNotGoBack) violations.push({ index, session: op.session, key: op.key, rule: 'monotonic-reads', saw: op.version, required: mustNotGoBack });", what: 'Detects time going backwards.', why: 'Seeing v5 then v3 confuses users and breaks client logic.', how: 'Strictly older than the newest version this session read.' },
    { src: 'read.set(slot, Math.max(mustNotGoBack, op.version));', what: 'Raises the read mark.', why: 'An old read must not lower the bar for the next one.', how: '`max`, so a violating read leaves the mark where it was.' },
  ],
  sample: [w('alice', 'name', 1), r('alice', 'name', 1), w('alice', 'name', 2), r('alice', 'name', 1), r('bob', 'name', 2), r('bob', 'name', 1)],
  cases: [
    { name: 'stale read after own edit', kind: 'example', input: [w('alice', 'name', 2), r('alice', 'name', 1)], expected: [{ index: 1, session: 'alice', key: 'name', rule: 'read-your-writes', saw: 1, required: 2 }], why: 'The profile-edit complaint.' },
    { name: 'going back in time', kind: 'example', input: [r('bob', 'k', 3), r('bob', 'k', 2)], expected: [{ index: 1, session: 'bob', key: 'k', rule: 'monotonic-reads', saw: 2, required: 3 }], why: 'Bob saw v3, then a laggier replica served v2.' },
    { name: 'other sessions’ writes do not bind', kind: 'edge', input: [w('alice', 'k', 5), r('bob', 'k', 1)], expected: [], why: 'Session guarantees say nothing across sessions; that would be a stronger model.' },
    { name: 'empty history', kind: 'edge', input: [], expected: [], why: 'Nothing to check.' },
    { name: 'a lagging replica breaks both rules at once', kind: 'failure', input: [w('c', 'k', 4), r('c', 'k', 4), r('c', 'k', 2)], expected: [{ index: 2, session: 'c', key: 'k', rule: 'read-your-writes', saw: 2, required: 4 }, { index: 2, session: 'c', key: 'k', rule: 'monotonic-reads', saw: 2, required: 4 }], why: 'One read, two broken promises, both reported.' },
  ],
  invalid: [{ name: 'negative version', input: [r('a', 'k', -1)], error: 'whole number', why: 'Versions start at 0.' }],
  failureScenarios: [
    'A failover to a replica that has not received recent writes breaks read-your-writes for every session at once.',
    'Round-robin load balancing across replicas with different lag causes monotonic-read violations even with no failure.',
  ],
  alternatives: [
    { name: 'Sticky sessions', tradeoff: 'Pin a session to one replica: simple, but breaks on failover and unbalances load.' },
    { name: 'Client-carried version token', tradeoff: 'The client sends its high-water mark and a replica serves only if it has caught up (or waits/redirects); robust, needs protocol support.' },
    { name: 'Read from the leader', tradeoff: 'Always fresh; the leader becomes the read bottleneck.' },
  ],
  complexity: { time: 'O(n) for n operations', space: 'O(s · k) marks', note: 'One pass with two maps.' },
  mistakes: ['Enforcing other sessions’ writes (that is a stronger model).', 'Lowering the read mark after a stale read, hiding later violations.', 'Keying marks by session only, mixing different keys.'],
  hints: ['What must a session remember to check its next read?', 'Two numbers per (session, key) are enough.', 'Compare first, then update.'],
  practice: ['Add the writes-follow-reads guarantee and decide what extra state it needs.', 'Sketch how a version token in a cookie would prevent the profile-edit bug.'],
  assessment: [
    { competency: 'predictive', prompt: 'History: bob reads k v3, alice writes k v4, bob reads k v3. Violations?', options: ['None', 'Monotonic reads', 'Read-your-writes', 'Both'], answer: 0, why: 'Bob saw no older version and wrote nothing.' },
    { competency: 'diagnostic', prompt: 'Violations appear only right after deploys. Suggest a cause.', answer: 'Deploys restart or rotate replicas, so sessions move to replicas that are behind; sticky routing is lost.', why: 'Links the model to operations.' },
  ],
};
