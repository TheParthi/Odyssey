import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type HlcEvent =
  | { readonly type: 'local'; readonly pt: number }
  | { readonly type: 'recv'; readonly pt: number; readonly l: number; readonly c: number };

export interface HlcInput { readonly l: number; readonly c: number; readonly maxDrift: number; readonly events: ReadonlyArray<HlcEvent> }

export function solve(input: HlcInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.maxDrift >= 0)) throw new Error('maxDrift must be non-negative');
  let l = input.l;
  let c = input.c;
  return input.events.map((e) => {
    if (e.type === 'local') {
      const next = Math.max(l, e.pt);
      c = next === l ? c + 1 : 0;
      l = next;
    } else {
      if (e.l - e.pt > input.maxDrift) {
        rec.step(`message ${String(e.l)}.${String(e.c)} is ${String(e.l - e.pt)} ahead of physical time: rejected`, { l, c });
        return `rejected (drift ${String(e.l - e.pt)})`;
      }
      const next = Math.max(l, e.l, e.pt);
      if (next === l && next === e.l) c = Math.max(c, e.c) + 1;
      else if (next === l) c = c + 1;
      else if (next === e.l) c = e.c + 1;
      else c = 0;
      l = next;
    }
    rec.step(`${e.type} at pt ${String(e.pt)} → ${String(l)}.${String(c)}`, { l, c });
    return `${String(l)}.${String(c)}`;
  });
}

const events: HlcEvent[] = [
  { type: 'local', pt: 10 },
  { type: 'local', pt: 10 },
  { type: 'recv', pt: 11, l: 15, c: 3 },
  { type: 'local', pt: 12 },
  { type: 'recv', pt: 20, l: 15, c: 9 },
  { type: 'recv', pt: 20, l: 20, c: 2 },
];

export const p089: BankProblem<HlcInput, ReadonlyArray<string>> = {
  id: 'sd-089',
  source: { number: 89, title: 'Advance a Hybrid Logical Clock', section: 'Distributed System Concepts', topics: ['Logical Clocks', 'Hybrid Logical Clocks', 'Distributed Systems'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(89, 'Advance a Hybrid Logical Clock', 'Distributed System Concepts'),
  statement:
    'A hybrid logical clock (HLC) is a pair l.c: l tracks the largest physical time seen, c breaks ties. On a local/send event at physical time pt: l′ = max(l, pt); c = c + 1 if l′ = l, else 0. On receiving l_m.c_m at pt: l′ = max(l, l_m, pt); c = max(c, c_m) + 1 if l′ equals both l and l_m; c + 1 if only l; c_m + 1 if only l_m; else 0. ' +
    'Messages whose l_m is more than maxDrift ahead of pt are rejected (state unchanged). Return "l.c" (or "rejected (drift d)") per event.',
  scenario: 'A globally distributed database wants timestamps that respect causality like logical clocks but stay close to wall-clock time so “read as of 10:00” means something.',
  requirements: ['Rules exactly as stated.', 'Drift guard.', 'Monotonic timestamps.'],
  constraints: ['Integer times.'],
  input: '{ l, c, maxDrift, events }',
  output: 'string[]',
  concepts: ['hybrid logical clocks', 'causality with physical time', 'clock skew bounds', 'monotonic timestamps'],
  prerequisites: ['Problem 82 (Lamport clocks)', 'Problem 88'],
  intuition: 'Use the wall clock when it moves forward; when it does not (or a message comes from “the future”), keep the bigger time and bump a small counter so order is still preserved.',
  algorithm: ['local: max with pt; counter resets if l moved.', 'recv: max of three; counter by which inputs tied.', 'Reject messages too far ahead.'],
  pseudocode: ['l2 = max(l, lm, pt)', 'c = l2==l==lm ? max(c,cm)+1 : l2==l ? c+1 : l2==lm ? cm+1 : 0'],
  solve,
  code: [
    { src: 'c = next === l ? c + 1 : 0;', what: 'Local tick.', why: 'If the wall clock did not advance, the counter keeps events ordered.', how: 'Reset when l moves.' },
    { src: 'if (e.l - e.pt > input.maxDrift) {', what: 'Drift guard.', why: 'One node with a wildly wrong clock would drag every HLC forward forever.', how: 'Reject far-future stamps.' },
    { src: 'if (next === l && next === e.l) c = Math.max(c, e.c) + 1;', what: 'Both at the max.', why: 'Must exceed both counters to stay after both histories.', how: 'Larger counter plus one.' },
    { src: 'else if (next === e.l) c = e.c + 1;', what: 'Message is ahead.', why: 'Adopt its time and order after it.', how: 'Its counter + 1.', alternative: 'TrueTime instead waits out a bounded uncertainty interval using GPS/atomic clocks.' },
  ],
  sample: { l: 0, c: 0, maxDrift: 1000, events },
  cases: [
    { name: 'six events', kind: 'example', input: { l: 0, c: 0, maxDrift: 1000, events }, expected: ['10.0', '10.1', '15.4', '15.5', '20.0', '20.3'], why: 'Physical time takes over again at 20.' },
    { name: 'no events', kind: 'edge', input: { l: 7, c: 2, maxDrift: 0, events: [] }, expected: [], why: 'Nothing to do.' },
    { name: 'a node with a broken clock', kind: 'failure', input: { l: 0, c: 0, maxDrift: 100, events: [{ type: 'recv', pt: 10, l: 1000, c: 0 }, { type: 'local', pt: 11 }] }, expected: ['rejected (drift 990)', '11.0'], why: 'Without the guard the clock would jump to 1000 and stay far from real time.' },
  ],
  invalid: [{ name: 'negative drift bound', input: { l: 0, c: 0, maxDrift: -1, events: [] }, error: 'non-negative', why: 'Meaningless.' }],
  failureScenarios: ['A skewed clock drags HLCs forward unless bounded (the failure case).', 'The counter can grow if physical time stalls.'],
  alternatives: [
    { name: 'Pure Lamport clocks', tradeoff: 'No physical meaning.' },
    { name: 'TrueTime commit wait', tradeoff: 'External consistency; needs special hardware and adds latency.' },
  ],
  complexity: { time: 'O(1) per event', space: 'O(1)', note: '' },
  mistakes: ['Resetting c when l did not change.', 'Ignoring the message counter on ties.', 'Letting l go backwards.'],
  hints: ['Which of the three times is biggest?', 'Which inputs equal it?', 'What does that do to c?'],
  practice: ['Process the sample with maxDrift 3 and find which message is rejected.', 'Encode l.c into one 64-bit integer.'],
  assessment: [
    { competency: 'predictive', prompt: 'State 50.2; local event at pt 40. New state?', options: ['50.3', '40.0', '50.0'], answer: 0, why: 'l stays 50, c+1.' },
    { competency: 'conceptual', prompt: 'Why bound how far ahead a received timestamp may be?', answer: 'An unbounded jump from one bad clock would push every node’s HLC far from real time permanently.', why: 'Skew containment.' },
  ],
};
