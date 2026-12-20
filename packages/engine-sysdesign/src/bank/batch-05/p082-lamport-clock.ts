import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type LamportEvent =
  | { readonly proc: string; readonly type: 'local' }
  | { readonly proc: string; readonly type: 'send'; readonly msg: string }
  | { readonly proc: string; readonly type: 'recv'; readonly msg: string };

export interface LamportInput {
  /** Events in the order they happen (a valid real-time order). */
  readonly events: ReadonlyArray<LamportEvent>;
}

export interface LamportOutput {
  readonly stamps: ReadonlyArray<number>;
  readonly clocks: Readonly<Record<string, number>>;
}

export function solve(input: LamportInput, rec: Recorder): LamportOutput {
  const clock = new Map<string, number>();
  const sent = new Map<string, number>();
  const stamps = input.events.map((e) => {
    const c = clock.get(e.proc) ?? 0;
    let t: number;
    if (e.type === 'recv') {
      const ts = sent.get(e.msg);
      if (ts === undefined) throw new Error(`${e.proc} receives ${e.msg}, which was never sent`);
      t = Math.max(c, ts) + 1;
      rec.step(`${e.proc} receives ${e.msg} (stamp ${String(ts)}): max(${String(c)}, ${String(ts)}) + 1 = ${String(t)}`, { proc: e.proc, t });
    } else {
      t = c + 1;
      if (e.type === 'send') {
        if (sent.has(e.msg)) throw new Error(`Message ${e.msg} is sent twice`);
        sent.set(e.msg, t);
      }
      rec.step(`${e.proc} ${e.type === 'send' ? `sends ${e.msg}` : 'local event'}: ${String(c)} + 1 = ${String(t)}`, { proc: e.proc, t });
    }
    clock.set(e.proc, t);
    return t;
  });
  const clocks = Object.fromEntries([...clock.entries()].sort(([a], [b]) => (a < b ? -1 : 1)));
  return { stamps, clocks };
}

const sample: LamportInput = {
  events: [
    { proc: 'P1', type: 'local' },
    { proc: 'P1', type: 'send', msg: 'm1' },
    { proc: 'P2', type: 'local' },
    { proc: 'P2', type: 'recv', msg: 'm1' },
    { proc: 'P2', type: 'send', msg: 'm2' },
    { proc: 'P1', type: 'recv', msg: 'm2' },
  ],
};

export const p082: BankProblem<LamportInput, LamportOutput> = {
  id: 'sd-082',
  source: { number: 82, title: 'Advance a Lamport Logical Clock', section: 'Distributed System Concepts', topics: ['Lamport Timestamps', 'Logical Clocks', 'Distributed Systems'], difficulty: 'Medium', access: 'free' },
  credit: credit(82, 'Advance a Lamport Logical Clock', 'Distributed System Concepts'),
  statement:
    'Each process keeps a counter starting at 0. A local event or a send adds 1 (a send carries the new value). A receive sets the counter to max(own, message stamp) + 1. Given events in a real-time order, return each event’s stamp and every process’s final counter (keys sorted). ' +
    'Refuse a receive of a message never sent, and a message id sent twice.',
  scenario: 'Logs from several services must be merged so that a cause always appears before its effect, but the machines’ wall clocks disagree by up to a second.',
  requirements: ['Stamps in event order.', 'If event a causes b (same process earlier, or send → its receive), stamp(a) < stamp(b).', 'Validate message ids.'],
  constraints: ['Stamps alone cannot tell whether two events were concurrent (see problem 87).'],
  input: '{ events: [{ proc, type: local | send | recv, msg? }] }',
  output: '{ stamps[], clocks }',
  concepts: ['happened-before', 'logical clocks', 'clock condition', 'total order with tie-breaks'],
  prerequisites: ['Problem 77'],
  intuition: 'A receiver must be “later” than the sender’s send. Jumping past the message’s stamp guarantees it.',
  algorithm: ['local/send: c = c + 1.', 'send: remember the stamp per message.', 'recv: c = max(c, stamp) + 1.'],
  pseudocode: ['for e in events:', '  if e.recv: c[p] = max(c[p], sent[e.msg]) + 1', '  else: c[p] += 1; if e.send: sent[e.msg] = c[p]'],
  solve,
  code: [
    { src: 'if (ts === undefined) throw new Error', what: 'Refuses receiving an unsent message.', why: 'The event order would violate causality.', how: 'Looks up the message’s send stamp.' },
    { src: 't = Math.max(c, ts) + 1;', what: 'The receive rule.', why: 'Guarantees the receive is stamped after the send.', how: 'Jump past whichever is larger.', alternative: 'Vector clocks keep one counter per process and can also detect concurrency.' },
    { src: 't = c + 1;', what: 'Local and send events tick once.', why: 'Later events on one process get larger stamps.', how: 'Adds one to the counter.' },
    { src: 'sent.set(e.msg, t);', what: 'Attaches the stamp to the message.', why: 'The receiver needs it.', how: 'Keyed by message id.' },
  ],
  sample,
  cases: [
    { name: 'ping-pong', kind: 'example', input: sample, expected: { stamps: [1, 2, 1, 3, 4, 5], clocks: { P1: 5, P2: 4 } }, why: 'P2 jumps from 1 to 3 on receiving m1 (stamp 2).' },
    { name: 'receiver already ahead', kind: 'edge', input: { events: [{ proc: 'P1', type: 'local' }, { proc: 'P1', type: 'local' }, { proc: 'P1', type: 'local' }, { proc: 'P2', type: 'send', msg: 'm' }, { proc: 'P1', type: 'recv', msg: 'm' }] }, expected: { stamps: [1, 2, 3, 1, 4], clocks: { P1: 4, P2: 1 } }, why: 'max(3, 1) + 1.' },
    { name: 'equal stamps are not simultaneity', kind: 'failure', input: { events: [{ proc: 'P1', type: 'local' }, { proc: 'P2', type: 'local' }] }, expected: { stamps: [1, 1], clocks: { P1: 1, P2: 1 } }, why: 'Two unrelated events get the same stamp; Lamport stamps cannot say whether events were concurrent.' },
  ],
  invalid: [{ name: 'receive before send', input: { events: [{ proc: 'P1', type: 'recv', msg: 'x' }] }, error: 'never sent', why: 'Causality violated.' }, { name: 'message sent twice', input: { events: [{ proc: 'P1', type: 'send', msg: 'm' }, { proc: 'P2', type: 'send', msg: 'm' }] }, error: 'sent twice', why: 'Two sends under one id would make a receive ambiguous.' }],
  failureScenarios: ['Using stamps to decide “which write was really last” picks an arbitrary winner among concurrent writes.', 'A process that forgets its counter after a restart can reuse stamps.'],
  alternatives: [
    { name: 'Vector clocks', tradeoff: 'Detect concurrency; size grows with processes.' },
    { name: 'Hybrid logical clocks', tradeoff: 'Close to wall-clock time while keeping causality.' },
  ],
  complexity: { time: 'O(events)', space: 'O(processes + messages)', note: '' },
  mistakes: ['Forgetting the +1 on receive.', 'Taking the message stamp without max.', 'Reading a < b in stamps as “a caused b”.'],
  hints: ['What must be true of a send and its receive?', 'What if the receiver is already ahead?', 'Can two events share a stamp?'],
  practice: ['Add a third process relaying m1 and stamp every event.', 'Break ties by process name to get a total order.'],
  assessment: [
    { competency: 'predictive', prompt: 'Receiver clock 7, message stamp 4. New clock?', options: ['8', '5', '11'], answer: 0, why: 'max(7, 4) + 1.' },
    { competency: 'conceptual', prompt: 'If stamp(a) < stamp(b), did a cause b?', answer: 'Not necessarily; the converse holds (a caused b implies a smaller stamp), but smaller stamps can belong to concurrent events.', why: 'Clock condition is one-way.' },
  ],
};
