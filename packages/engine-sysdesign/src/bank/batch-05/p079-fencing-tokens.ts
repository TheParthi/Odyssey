import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface FencingInput {
  /** Writes in the order they reach the storage service. */
  readonly writes: ReadonlyArray<{ readonly client: string; readonly token: number; readonly value: string }>;
}

export interface FencingOutput {
  readonly results: ReadonlyArray<'accepted' | 'rejected'>;
  readonly value: string | null;
  readonly highestToken: number | null;
}

export function solve(input: FencingInput, rec: Recorder): FencingOutput {
  let highest: number | null = null;
  let value: string | null = null;
  const results = input.writes.map((w) => {
    if (!Number.isInteger(w.token) || w.token < 0) throw new Error(`${w.client}: token must be a non-negative whole number`);
    if (highest !== null && w.token < highest) {
      rec.step(`${w.client} writes "${w.value}" with token ${String(w.token)} < ${String(highest)}: stale lock holder, rejected`, { highest, value });
      return 'rejected' as const;
    }
    highest = w.token;
    value = w.value;
    rec.step(`${w.client} writes "${w.value}" with token ${String(w.token)}: accepted`, { highest, value });
    return 'accepted' as const;
  });
  return { results, value, highestToken: highest };
}

const sample: FencingInput = {
  writes: [
    { client: 'A', token: 33, value: 'a1' },
    { client: 'B', token: 34, value: 'b1' },
    { client: 'A', token: 33, value: 'a2' },
    { client: 'B', token: 34, value: 'b2' },
  ],
};

export const p079: BankProblem<FencingInput, FencingOutput> = {
  id: 'sd-079',
  source: { number: 79, title: 'Validate Fencing Tokens', section: 'Distributed System Concepts', topics: ['Distributed Locks', 'Fencing Tokens', 'Failure Safety'], difficulty: 'Medium', access: 'free' },
  credit: credit(79, 'Validate Fencing Tokens', 'Distributed System Concepts'),
  statement:
    'A lock service hands out a strictly increasing fencing token with every lock grant. The storage service remembers the highest token it has seen and rejects any write carrying a smaller one; equal tokens are accepted (the same holder writing again). ' +
    'Given writes in arrival order, return accepted/rejected for each, the final stored value and the highest token.',
  scenario: 'Client A takes the lock, then freezes in a long pause. Its lease expires and B gets the lock. A wakes up, still believing it holds the lock, and tries to write. Only the storage can stop it.',
  requirements: ['Reject token < highest seen.', 'Accept token ≥ highest seen.', 'Storage keeps state across writes.'],
  constraints: ['The lock service is assumed to issue increasing tokens; storage does not trust clients otherwise.'],
  input: '{ writes: [{ client, token, value }] }',
  output: '{ results[], value, highestToken }',
  concepts: ['fencing tokens', 'lease expiry', 'process pauses', 'safety enforced at the resource'],
  prerequisites: ['Problem 77 (timeouts)'],
  intuition: 'A lock alone cannot stop a client that does not know it lost the lock. Numbering the grants lets the resource itself refuse old holders.',
  algorithm: ['For each write: if token < highest, reject.', 'Otherwise accept, store the value, raise highest.'],
  pseudocode: ['for w in writes:', '  if highest is set and w.token < highest: reject', '  else: highest = w.token; value = w.value; accept'],
  solve,
  code: [
    { src: 'if (!Number.isInteger(w.token) || w.token < 0) throw new Error', what: 'Validates the token.', why: 'A malformed token must not slip past the check.', how: 'Whole and non-negative.' },
    { src: 'if (highest !== null && w.token < highest) {', what: 'The fence check itself.', why: 'A smaller token belongs to a lock grant that has since been superseded.', how: 'Strictly smaller is rejected; equal passes.' },
    { src: 'highest = w.token;', what: 'Raises the high-water mark.', why: 'From now on older holders are fenced off.', how: 'Only on accepted writes.' },
    { src: 'value = w.value;', what: 'Applies the write.', why: 'The point of the check is to protect this value.', how: 'Last accepted write wins.', alternative: 'Compare-and-set on a version number gives similar protection without a lock service.' },
  ],
  sample,
  cases: [
    { name: 'paused client wakes up', kind: 'failure', input: sample, expected: { results: ['accepted', 'accepted', 'rejected', 'accepted'], value: 'b2', highestToken: 34 }, why: 'A’s late write with token 33 is fenced off.' },
    { name: 'same holder writes twice', kind: 'example', input: { writes: [{ client: 'A', token: 7, value: 'x' }, { client: 'A', token: 7, value: 'y' }] }, expected: { results: ['accepted', 'accepted'], value: 'y', highestToken: 7 }, why: 'Equal tokens are allowed.' },
    { name: 'no writes', kind: 'edge', input: { writes: [] }, expected: { results: [], value: null, highestToken: null }, why: 'Nothing stored yet.' },
  ],
  invalid: [{ name: 'fractional token', input: { writes: [{ client: 'A', token: 1.5, value: 'x' }] }, error: 'non-negative whole number', why: 'Tokens are counters.' }],
  failureScenarios: ['Storage that does not check tokens lets a paused client overwrite newer data (the failure case).', 'A lock service that reuses tokens after a restart breaks the fence.'],
  alternatives: [
    { name: 'Lease without tokens', tradeoff: 'Simpler; unsafe when a holder pauses past its lease.' },
    { name: 'Conditional writes on version', tradeoff: 'No lock needed; contention causes retries.' },
  ],
  complexity: { time: 'O(writes)', space: 'O(writes)', note: 'O(1) state in the storage itself.' },
  mistakes: ['Rejecting equal tokens (blocks the legitimate holder).', 'Checking the token in the client instead of the storage.', 'Assuming lease expiry is enough.'],
  hints: ['Who can know that A’s lock expired?', 'What number does the storage remember?', 'What about the same token twice?'],
  practice: ['Add a second resource with its own high-water mark and replay the sample.', 'What happens if the lock service restarts and issues token 1 again?'],
  assessment: [
    { competency: 'predictive', prompt: 'Tokens arrive 5, 6, 5, 7. Which are rejected?', options: ['the second 5', 'the 6', 'none', 'the 7'], answer: 0, why: '5 < 6.' },
    { competency: 'conceptual', prompt: 'Why must the storage, not the client, check the token?', answer: 'A paused client does not know its lock expired, so only the resource can reliably refuse it.', why: 'Where safety lives.' },
  ],
};
