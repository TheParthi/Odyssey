import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type PaxosMsg =
  | { readonly type: 'prepare'; readonly n: number }
  | { readonly type: 'accept'; readonly n: number; readonly v: string }
  | { readonly type: 'restart' };

export interface AcceptorInput { readonly durable: boolean; readonly msgs: ReadonlyArray<PaxosMsg> }

export function solve(input: AcceptorInput, rec: Recorder): ReadonlyArray<string> {
  let promised = 0;
  let accepted: { n: number; v: string } | null = null;
  return input.msgs.map((m) => {
    let out: string;
    if (m.type === 'restart') {
      if (!input.durable) { promised = 0; accepted = null; out = 'restarted (state lost)'; } else out = 'restarted';
    } else {
      if (!Number.isInteger(m.n) || m.n < 1) throw new Error('Proposal numbers must be positive integers');
      if (m.type === 'prepare') {
        if (m.n > promised) {
          promised = m.n;
          out = `promise ${String(m.n)}, ${accepted === null ? 'none' : `prior ${String(accepted.n)}:${accepted.v}`}`;
        } else out = `nack (promised ${String(promised)})`;
      } else if (m.n >= promised) {
        promised = m.n;
        accepted = { n: m.n, v: m.v };
        out = `accepted ${String(m.n)}:${m.v}`;
      } else out = `nack (promised ${String(promised)})`;
    }
    rec.step(`${m.type}${'n' in m ? ` ${String(m.n)}` : ''} → ${out}`, { promised, accepted });
    return out;
  });
}

const msgs: PaxosMsg[] = [
  { type: 'prepare', n: 1 },
  { type: 'accept', n: 1, v: 'x' },
  { type: 'prepare', n: 3 },
  { type: 'accept', n: 2, v: 'y' },
  { type: 'prepare', n: 2 },
  { type: 'accept', n: 3, v: 'x' },
  { type: 'prepare', n: 3 },
];

export const p092: BankProblem<AcceptorInput, ReadonlyArray<string>> = {
  id: 'sd-092',
  source: { number: 92, title: 'Implement a Paxos Acceptor', section: 'Distributed System Concepts', topics: ['Paxos', 'Consensus', 'State Machine'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(92, 'Implement a Paxos Acceptor', 'Distributed System Concepts'),
  statement:
    'A single-decree Paxos acceptor keeps the highest proposal number it has promised and the last proposal it accepted. prepare(n): if n is greater than the promise, promise n and reply with the previously accepted proposal (or none); otherwise nack. accept(n, v): if n ≥ the promise, accept it (and promise n); otherwise nack. ' +
    'restart simulates a crash: a durable acceptor keeps its state; a non-durable one forgets it. Return the reply to each message.',
  scenario: 'Five replicas must agree on which node holds a lock even while proposers crash and retry. Each acceptor’s promises are what make two different values impossible.',
  requirements: ['Strictly greater for prepare, ≥ for accept.', 'Report the prior accepted value.', 'Durability simulated.'],
  constraints: ['Single decree; positive integer proposal numbers.'],
  input: '{ durable, msgs }',
  output: 'string[]',
  concepts: ['Paxos phases', 'promises', 'why acceptors report prior values', 'durable state before replying'],
  prerequisites: ['Problem 84 (quorums)', 'Problem 86'],
  intuition: 'A promise is “I will ignore anything older than n.” Reporting what you already accepted forces a new proposer to carry the possibly chosen value forward instead of overwriting it.',
  algorithm: ['prepare: n > promised → promise and report accepted.', 'accept: n ≥ promised → accept.', 'restart: keep or lose state.'],
  pseudocode: ['prepare(n): if n > p: p = n; reply promise(accepted)', 'accept(n, v): if n >= p: p = n; acc = (n, v)'],
  solve,
  code: [
    { src: 'if (!input.durable) { promised = 0; accepted = null; out = \'restarted (state lost)\'; }', what: 'Crash without persistence.', why: 'Shows why promises must reach disk before the reply is sent.', how: 'State resets.' },
    { src: 'if (m.n > promised) {', what: 'Prepare check.', why: 'An equal number was already promised to the same proposer round.', how: 'Strictly greater.' },
    { src: "out = `promise ${String(m.n)}, ${accepted === null ? 'none' : `prior ${String(accepted.n)}:${accepted.v}`}`;", what: 'Promise with history.', why: 'The proposer must adopt the highest prior value it hears.', how: 'Include accepted (n, v).' },
    { src: '} else if (m.n >= promised) {', what: 'Accept check.', why: 'Accepting the number you promised is the point of phase 2.', how: 'Greater or equal.', alternative: 'Multi-Paxos skips phase 1 for a stable leader and only runs accepts.' },
  ],
  sample: { durable: true, msgs },
  cases: [
    { name: 'two proposers', kind: 'example', input: { durable: true, msgs }, expected: ['promise 1, none', 'accepted 1:x', 'promise 3, prior 1:x', 'nack (promised 3)', 'nack (promised 3)', 'accepted 3:x', 'nack (promised 3)'], why: 'Proposer 3 learnt x and re-proposed it.' },
    { name: 'accept without prepare', kind: 'edge', input: { durable: true, msgs: [{ type: 'accept', n: 5, v: 'z' }] }, expected: ['accepted 5:z'], why: 'Nothing promised yet, so 5 ≥ 0.' },
    { name: 'acceptor forgets after a crash', kind: 'failure', input: { durable: false, msgs: [{ type: 'prepare', n: 2 }, { type: 'accept', n: 2, v: 'a' }, { type: 'restart' }, { type: 'accept', n: 1, v: 'b' }] }, expected: ['promise 2, none', 'accepted 2:a', 'restarted (state lost)', 'accepted 1:b'], why: 'It broke its promise to 2: a different value could now be chosen. Durable acceptors would nack.' },
  ],
  invalid: [{ name: 'proposal number zero', input: { durable: true, msgs: [{ type: 'prepare', n: 0 }] }, error: 'positive integers', why: 'Numbers start at 1.' }],
  failureScenarios: ['Losing promises on restart breaks safety (the failure case).', 'Duelling proposers can livelock without a leader.'],
  alternatives: [
    { name: 'Raft', tradeoff: 'Easier to understand and implement; a strong leader.' },
    { name: 'Flexible Paxos quorums', tradeoff: 'Smaller phase-2 quorums; larger phase-1 quorums.' },
  ],
  complexity: { time: 'O(1) per message', space: 'O(1)', note: '' },
  mistakes: ['Using ≥ for prepare.', 'Not returning the prior accepted value.', 'Replying before persisting.'],
  hints: ['What did the acceptor promise?', 'What has it accepted?', 'What does a restart erase?'],
  practice: ['Run the failure case with durable: true.', 'Add the proposer that collects a majority of promises.'],
  assessment: [
    { competency: 'predictive', prompt: 'Promised 4, accepted 2:q. prepare 6 reply?', options: ['promise 6, prior 2:q', 'promise 6, none', 'nack'], answer: 0, why: 'Greater than 4; reports the prior value.' },
    { competency: 'conceptual', prompt: 'Why must an acceptor persist its promise before replying?', answer: 'After a crash it could otherwise accept an older proposal it promised to ignore, allowing two values to be chosen.', why: 'Safety.' },
  ],
};
