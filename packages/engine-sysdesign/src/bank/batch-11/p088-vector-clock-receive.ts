import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Clock = Readonly<Record<string, number>>;
export type ClockEvent = 'local' | 'send' | { readonly recv: Clock };

export interface ReceiveInput { readonly node: string; readonly clock: Clock; readonly events: ReadonlyArray<ClockEvent> }

const show = (c: Map<string, number>): string => [...c].filter(([, v]) => v > 0).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}:${String(v)}`).join(',');

export function solve(input: ReceiveInput, rec: Recorder): ReadonlyArray<string> {
  const clock = new Map(Object.entries(input.clock));
  return input.events.map((e) => {
    if (typeof e !== 'string') {
      if ((e.recv[input.node] ?? 0) > (clock.get(input.node) ?? 0)) throw new Error(`Message claims more of ${input.node}'s own entry than ${input.node} has produced`);
      for (const [k, v] of Object.entries(e.recv)) clock.set(k, Math.max(clock.get(k) ?? 0, v));
    }
    clock.set(input.node, (clock.get(input.node) ?? 0) + 1);
    const out = show(clock);
    rec.step(`${typeof e === 'string' ? e : `receive ${JSON.stringify(e.recv)}`} → ${out}`, { out });
    return out;
  });
}

export const p088: BankProblem<ReceiveInput, ReadonlyArray<string>> = {
  id: 'sd-088',
  source: { number: 88, title: 'Update a Vector Clock on Receive', section: 'Distributed System Concepts', topics: ['Vector Clocks', 'Message Ordering', 'Distributed Systems'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(88, 'Update a Vector Clock on Receive', 'Distributed System Concepts'),
  statement:
    'Node `node` keeps a vector clock. A local event or send increments its own entry. On receiving a message stamped with clock m, it first takes the entry-wise maximum of its clock and m, then increments its own entry. ' +
    'Return the clock after each event as "id:n" pairs sorted by id, zero entries omitted. A message whose entry for this node exceeds the node’s own count is impossible and refused.',
  scenario: 'A chat service stamps every message with a vector clock so each device can show replies after the messages they answer, even when the network reorders them.',
  requirements: ['Merge before increment.', 'Deterministic formatting.', 'Impossible stamps refused.'],
  constraints: ['Clocks start from the given state.'],
  input: '{ node, clock, events: ("local" | "send" | { recv })[] }',
  output: 'string[]',
  concepts: ['vector clock update rules', 'causal ordering', 'merge = entry-wise max'],
  prerequisites: ['Problem 87'],
  intuition: 'Receiving a message means you now know everything its sender knew. Take the larger count for every node, then count the receive itself as your own new event.',
  algorithm: ['local/send: own++.', 'recv: clock = max(clock, m) entry-wise; own++.'],
  pseudocode: ['if recv: for k: c[k] = max(c[k], m[k])', 'c[self] += 1'],
  solve,
  code: [
    { src: 'if ((e.recv[input.node] ?? 0) > (clock.get(input.node) ?? 0)) throw new Error', what: 'Sanity check.', why: 'Nobody can know more about this node’s events than the node itself.', how: 'Compare own entries.' },
    { src: 'for (const [k, v] of Object.entries(e.recv)) clock.set(k, Math.max(clock.get(k) ?? 0, v));', what: 'Merges the sender history.', why: 'The receiver inherits the sender’s causal history.', how: 'Entry-wise maximum.' },
    { src: 'clock.set(input.node, (clock.get(input.node) ?? 0) + 1);', what: 'Counts this event.', why: 'Every event, including a receive, must be distinguishable.', how: 'Own entry + 1.', alternative: 'Some variants do not increment on receive; then a receive and the next send share a stamp.' },
    { src: 'const out = show(clock);', what: 'Canonical form.', why: 'Stable output for comparison and logs.', how: 'Sorted ids, zeros dropped.' },
  ],
  sample: { node: 'B', clock: {}, events: ['local', { recv: { A: 2 } }, 'send', { recv: { A: 1, C: 4 } }] },
  cases: [
    { name: 'local, receive, send, receive', kind: 'example', input: { node: 'B', clock: {}, events: ['local', { recv: { A: 2 } }, 'send', { recv: { A: 1, C: 4 } }] }, expected: ['B:1', 'A:2,B:2', 'A:2,B:3', 'A:2,B:4,C:4'], why: 'A stays at 2 because the second message was older.' },
    { name: 'no events', kind: 'edge', input: { node: 'A', clock: { A: 3 }, events: [] }, expected: [], why: 'Nothing happens.' },
    { name: 'late duplicate delivery', kind: 'failure', input: { node: 'A', clock: { A: 5, B: 2 }, events: [{ recv: { A: 3, B: 1 } }] }, expected: ['A:6,B:2'], why: 'A resent old message still advances the clock and looks like a new event; deduplicate by message id before processing.' },
  ],
  invalid: [{ name: 'message from my own future', input: { node: 'B', clock: { B: 1 }, events: [{ recv: { B: 7 } }] }, error: 'own entry', why: 'Corrupt or forged stamp.' }],
  failureScenarios: ['Duplicates inflate clocks unless filtered (the failure case).', 'Clock size grows with every node that ever wrote.'],
  alternatives: [
    { name: 'Lamport clock', tradeoff: 'One integer; cannot detect concurrency.' },
    { name: 'Hybrid logical clock (problem 89)', tradeoff: 'Close to wall time; no concurrency detection.' },
  ],
  complexity: { time: 'O(nodes) per event', space: 'O(nodes)', note: '' },
  mistakes: ['Incrementing before merging.', 'Replacing instead of max-merging.', 'Forgetting to increment on receive.'],
  hints: ['What does the message tell you about other nodes?', 'Which entry is yours?', 'In which order: merge or increment?'],
  practice: ['Run node A’s side of the sample.', 'Add a "deliver only when causally ready" check.'],
  assessment: [
    { competency: 'predictive', prompt: 'B at {B:2}; receives {A:4,B:1}. New clock?', options: ['A:4,B:3', 'A:4,B:2', 'A:5,B:3'], answer: 0, why: 'Max then B+1.' },
    { competency: 'conceptual', prompt: 'Why merge with max rather than sum?', answer: 'Entries count events seen; seeing the same events twice must not count them twice.', why: 'Idempotent knowledge.' },
  ],
};
