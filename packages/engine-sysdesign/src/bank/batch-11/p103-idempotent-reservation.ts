import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type ReservationCmd =
  | { readonly saga: string; readonly cmd: 'reserve'; readonly qty: number }
  | { readonly saga: string; readonly cmd: 'cancel' }
  | { readonly saga: string; readonly cmd: 'confirm' };

export interface ReservationInput { readonly stock: number; readonly commands: ReadonlyArray<ReservationCmd> }

export interface ReservationOutput { readonly log: ReadonlyArray<string>; readonly available: number }

type State = 'reserved' | 'confirmed' | 'cancelled' | 'rejected';

export function solve(input: ReservationInput, rec: Recorder): ReservationOutput {
  if (!Number.isInteger(input.stock) || input.stock < 0) throw new Error('Stock must be a non-negative integer');
  let available = input.stock;
  const sagas = new Map<string, { state: State; qty: number }>();
  const log = input.commands.map((c) => {
    const s = sagas.get(c.saga);
    let out: string;
    if (c.cmd === 'reserve') {
      if (!Number.isInteger(c.qty) || c.qty < 1) throw new Error('Quantity must be a positive integer');
      if (s === undefined) {
        if (c.qty <= available) { available -= c.qty; sagas.set(c.saga, { state: 'reserved', qty: c.qty }); out = 'reserved'; }
        else { sagas.set(c.saga, { state: 'rejected', qty: 0 }); out = `rejected: insufficient (${String(available)} < ${String(c.qty)})`; }
      } else out = s.state === 'cancelled' ? 'ignored: cancelled' : `already ${s.state}`;
    } else if (c.cmd === 'cancel') {
      if (s === undefined) { sagas.set(c.saga, { state: 'cancelled', qty: 0 }); out = 'cancelled (nothing reserved)'; }
      else if (s.state === 'reserved') { available += s.qty; s.state = 'cancelled'; out = 'cancelled'; }
      else if (s.state === 'confirmed') out = 'refused: confirmed';
      else out = `already ${s.state}`;
    } else if (s?.state === 'reserved') { s.state = 'confirmed'; out = 'confirmed'; }
    else out = s?.state === 'confirmed' ? 'already confirmed' : `refused: ${s?.state ?? 'unknown'}`;
    rec.step(`${c.saga} ${c.cmd} → ${out} (available ${String(available)})`, { available });
    return out;
  });
  return { log, available };
}

const commands: ReservationCmd[] = [
  { saga: 'S1', cmd: 'reserve', qty: 4 },
  { saga: 'S1', cmd: 'reserve', qty: 4 },
  { saga: 'S2', cmd: 'reserve', qty: 7 },
  { saga: 'S3', cmd: 'cancel' },
  { saga: 'S3', cmd: 'reserve', qty: 2 },
  { saga: 'S1', cmd: 'confirm' },
  { saga: 'S1', cmd: 'cancel' },
  { saga: 'S4', cmd: 'reserve', qty: 6 },
  { saga: 'S4', cmd: 'cancel' },
  { saga: 'S4', cmd: 'cancel' },
];

export const p103: BankProblem<ReservationInput, ReservationOutput> = {
  id: 'sd-103',
  source: { number: 103, title: 'Build an Idempotent Saga Reservation Service', section: 'Distributed Transactions', topics: ['Saga Pattern', 'Distributed Transactions', 'Idempotency', 'State Machine'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(103, 'Build an Idempotent Saga Reservation Service', 'Distributed Transactions'),
  statement:
    'An inventory service takes saga commands that may be duplicated or arrive out of order. Per saga id it keeps a state machine: reserve (new saga) → "reserved" if stock allows, else "rejected: insufficient (have < want)"; repeat commands answer "already <state>". cancel releases a reservation ("cancelled"); a cancel for an unknown saga records a tombstone ("cancelled (nothing reserved)") so a late reserve is "ignored: cancelled"; a confirmed saga refuses cancel. ' +
    'confirm turns reserved into confirmed; otherwise "already confirmed" or "refused: <state|unknown>". Return the log and the stock still available.',
  scenario: 'The orchestrator times out waiting for “reserved”, cancels the saga, then the original reserve finally arrives. Without a tombstone the service would lock stock for an order that no longer exists.',
  requirements: ['Idempotent per saga.', 'Cancel-before-reserve handled.', 'No overselling.'],
  constraints: ['Single product; integer quantities.'],
  input: '{ stock, commands }',
  output: '{ log, available }',
  concepts: ['idempotent receivers', 'state machines', 'tombstones for out-of-order cancel', 'saga participants'],
  prerequisites: ['Problem 100', 'Problem 102'],
  intuition: 'Remember every saga you have heard of and where it stands. A repeat just gets the same answer; a cancel that arrives first leaves a note so the late reserve is ignored.',
  algorithm: ['Look up the saga state.', 'Apply the transition table.', 'Adjust stock only on real transitions.'],
  pseudocode: ['reserve: new → reserved/rejected; else "already"', 'cancel: reserved → release; new → tombstone', 'confirm: reserved → confirmed'],
  solve,
  code: [
    { src: "if (c.qty <= available) { available -= c.qty; sagas.set(c.saga, { state: 'reserved', qty: c.qty }); out = 'reserved'; }", what: 'Real reservation.', why: 'Only a saga’s first reserve may touch stock.', how: 'Check, subtract, remember.' },
    { src: "} else out = s.state === 'cancelled' ? 'ignored: cancelled' : `already ${s.state}`;", what: 'Duplicate or late reserve.', why: 'Retries must not reserve twice; late reserves after cancel must not lock stock.', how: 'Answer from stored state.' },
    { src: "if (s === undefined) { sagas.set(c.saga, { state: 'cancelled', qty: 0 }); out = 'cancelled (nothing reserved)'; }", what: 'Leaves a tombstone.', why: 'The cancel overtook the reserve on the network.', how: 'Remember the saga as cancelled.' },
    { src: "else if (s.state === 'reserved') { available += s.qty; s.state = 'cancelled'; out = 'cancelled'; }", what: 'Compensation.', why: 'Returns stock exactly once.', how: 'State changes, so a repeat is a no-op.', alternative: 'Reservations with expiry release stock automatically if the saga never confirms.' },
  ],
  sample: { stock: 10, commands },
  cases: [
    { name: 'mixed commands', kind: 'example', input: { stock: 10, commands }, expected: { log: ['reserved', 'already reserved', 'rejected: insufficient (6 < 7)', 'cancelled (nothing reserved)', 'ignored: cancelled', 'confirmed', 'refused: confirmed', 'reserved', 'cancelled', 'already cancelled'], available: 6 }, why: 'S1 keeps 4; S4 reserved and released 6.' },
    { name: 'no commands', kind: 'edge', input: { stock: 3, commands: [] }, expected: { log: [], available: 3 }, why: 'Untouched.' },
    { name: 'retry storm', kind: 'failure', input: { stock: 5, commands: [{ saga: 'S', cmd: 'reserve', qty: 3 }, { saga: 'S', cmd: 'reserve', qty: 3 }, { saga: 'S', cmd: 'reserve', qty: 3 }] }, expected: { log: ['reserved', 'already reserved', 'already reserved'], available: 2 }, why: 'Without per-saga idempotency the retries would try to reserve 9 and oversell.' },
  ],
  invalid: [{ name: 'zero quantity', input: { stock: 5, commands: [{ saga: 'S', cmd: 'reserve', qty: 0 }] }, error: 'positive integer', why: 'Nothing to reserve.' }],
  failureScenarios: ['Non-idempotent reserve oversells under retries (the failure case).', 'Without tombstones, late reserves lock stock forever.'],
  alternatives: [
    { name: 'Idempotency keys only (no state machine)', tradeoff: 'Handles duplicates; not out-of-order cancel.' },
    { name: 'Expiring holds', tradeoff: 'Self-healing; needs a timer process.' },
  ],
  complexity: { time: 'O(1) per command', space: 'O(sagas)', note: 'Tombstones can be expired after a safe window.' },
  mistakes: ['Releasing stock on a duplicate cancel.', 'Ignoring cancels for unknown sagas.', 'Letting confirmed sagas be cancelled.'],
  hints: ['Have we seen this saga before?', 'What state is it in?', 'Does this command change stock?'],
  practice: ['Add expiry: a reservation not confirmed within T is released.', 'Support multiple products.'],
  assessment: [
    { competency: 'predictive', prompt: 'cancel S, then reserve S 2. Second result?', options: ['ignored: cancelled', 'reserved'], answer: 0, why: 'Tombstone.' },
    { competency: 'conceptual', prompt: 'Why record a cancel for a saga you have never seen?', answer: 'The reserve may still be in flight; the tombstone stops it from locking stock for a cancelled saga.', why: 'Out-of-order delivery.' },
  ],
};
