import { lldCredit, t, type LldProblem } from '../types.js';

type VehicleType = 'car' | 'bike' | 'truck';

export type TicketOp =
  | { readonly op: 'open'; readonly car: number; readonly bike: number; readonly truck: number }
  | { readonly op: 'enter'; readonly plate: string; readonly type: VehicleType; readonly at: number }
  | { readonly op: 'exit'; readonly ticket: string; readonly at: number }
  | { readonly op: 'lost'; readonly plate: string };

class Ticket {
  closed = false;
  constructor(readonly id: string, readonly plate: string, readonly type: VehicleType, readonly inAt: number) {}
}

interface FeePolicy {
  fee(ticket: Ticket, outAt: number): number;
  lostFee(): number;
}

/** Every started hour is charged, with a minimum of one hour. */
class HourlyFee implements FeePolicy {
  private readonly perHour: Readonly<Record<VehicleType, number>> = { car: 20, bike: 10, truck: 50 };
  fee(ticket: Ticket, outAt: number): number {
    const hours = Math.max(1, Math.ceil((outAt - ticket.inAt) / 60));
    return hours * this.perHour[ticket.type];
  }
  lostFee(): number {
    return 200;
  }
}

class SpaceCounter {
  private readonly free: Record<VehicleType, number>;
  constructor(car: number, bike: number, truck: number) {
    this.free = { car, bike, truck };
  }
  take(type: VehicleType): boolean {
    if (this.free[type] === 0) return false;
    this.free[type] -= 1;
    return true;
  }
  release(type: VehicleType): void {
    this.free[type] += 1;
  }
}

class TicketOffice {
  private readonly tickets = new Map<string, Ticket>();
  private next = 1;
  constructor(private readonly spaces: SpaceCounter, private readonly pricing: FeePolicy) {}

  enter(plate: string, type: VehicleType, at: number): string {
    if (!this.spaces.take(type)) return `refused: no ${type} space`;
    const ticket = new Ticket(`T${String(this.next++)}`, plate, type, at);
    this.tickets.set(ticket.id, ticket);
    return `ticket ${ticket.id} for ${plate} (${type})`;
  }

  exit(id: string, at: number): string {
    const ticket = this.tickets.get(id);
    if (ticket === undefined) throw new Error(`Unknown ticket ${id}`);
    if (ticket.closed) throw new Error(`Ticket ${id} already closed`);
    if (at < ticket.inAt) throw new Error(`Exit time is before entry for ${id}`);
    return this.close(ticket, this.pricing.fee(ticket, at));
  }

  lost(plate: string): string {
    const ticket = [...this.tickets.values()].find((x) => x.plate === plate && !x.closed);
    if (ticket === undefined) throw new Error(`No open ticket for ${plate}`);
    return `lost ticket for ${plate}: ${this.close(ticket, this.pricing.lostFee())}`;
  }

  private close(ticket: Ticket, amount: number): string {
    ticket.closed = true;
    this.spaces.release(ticket.type);
    return `${ticket.id} paid ${String(amount)}`;
  }
}

function simulate(ops: ReadonlyArray<TicketOp>): string[] {
  let office: TicketOffice | null = null;
  const need = (): TicketOffice => {
    if (office === null) throw new Error('The car park is not open yet');
    return office;
  };
  return ops.map((o) => {
    switch (o.op) {
      case 'open':
        office = new TicketOffice(new SpaceCounter(o.car, o.bike, o.truck), new HourlyFee());
        return 'open';
      case 'enter':
        return need().enter(o.plate, o.type, o.at);
      case 'exit':
        return need().exit(o.ticket, o.at);
      case 'lost':
        return need().lost(o.plate);
    }
  });
}

const source = { number: 2, title: 'Parking Ticket', level: 'Beginner', origin: 'owner-brief' } as const;
const open: TicketOp = { op: 'open', car: 2, bike: 1, truck: 1 };

export const l02: LldProblem<ReadonlyArray<TicketOp>, string[]> = {
  id: 'lld-02',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD parking system', url: 'https://www.techinterview.org/post/3233466145/lld-parking-system/' }]),
  statement:
    'Design the ticketing part of a car park: a vehicle entering gets a ticket if a space of its type is free; on exit the ticket is priced by time and vehicle type and closed, freeing the space. A driver who lost the ticket pays a flat penalty.',
  functional: ['Issue a ticket on entry when a space of that type is free.', 'Price a ticket on exit by started hours and vehicle type.', 'Handle a lost ticket with a flat fee.', 'Free the space when a ticket closes.'],
  nonFunctional: ['A ticket can be paid only once.', 'Pricing rules change often and should not touch ticket handling.'],
  clarifying: [
    { question: 'How is time charged?', assumption: 'Every started hour, minimum one hour. Car 20, bike 10, truck 50 per hour.' },
    { question: 'Lost ticket?', assumption: 'Flat 200, found by plate.' },
    { question: 'Specific spot numbers?', assumption: 'No; only counts per type (Parking Lot, problem 9, assigns spots).' },
  ],
  entities: [
    { name: 'TicketOffice', responsibility: 'Issues, closes and looks up tickets.' },
    { name: 'Ticket', responsibility: 'Records who entered, with what, and when; whether it is closed.' },
    { name: 'FeePolicy', responsibility: 'The pricing contract.' },
    { name: 'HourlyFee', responsibility: 'Started-hour pricing per vehicle type and the lost-ticket fee.' },
    { name: 'SpaceCounter', responsibility: 'Free spaces per vehicle type.' },
  ],
  relationships: [
    { from: 'TicketOffice', to: 'Ticket', kind: 'composition', multiplicity: '1 → 0..*', why: 'Tickets are created and owned by the office.' },
    { from: 'TicketOffice', to: 'FeePolicy', kind: 'association', multiplicity: '1 → 1', why: 'The office asks the policy for a price; it does not know the rules.' },
    { from: 'HourlyFee', to: 'FeePolicy', kind: 'realization', multiplicity: '', why: 'One concrete pricing scheme among possible others.' },
    { from: 'TicketOffice', to: 'SpaceCounter', kind: 'association', multiplicity: '1 → 1', why: 'Entry and exit change free-space counts.' },
  ],
  model: {
    types: [
      t('office', 'TicketOffice', 'class', ['enter:ticketing', 'exit:ticketing', 'lost:ticketing', '-close:ticketing'], [['tickets', 'ticket'], ['pricing', 'fee'], ['spaces', 'spaces']]),
      t('ticket', 'Ticket', 'class', ['closed:ticketing']),
      t('fee', 'FeePolicy', 'interface', ['fee:pricing', 'lostFee:pricing']),
      t('hourly', 'HourlyFee', 'class', ['fee:pricing', 'lostFee:pricing'], [], ['fee']),
      t('spaces', 'SpaceCounter', 'class', ['take:capacity', 'release:capacity']),
    ],
  },
  patterns: [{ name: 'Strategy', where: 'FeePolicy / HourlyFee', why: 'Pricing is the part most likely to change (weekend rates, dynamic pricing); swapping a policy object leaves ticket handling untouched.' }],
  simulate,
  code: [
    { src: 'interface FeePolicy {', what: 'Pricing is behind an interface.', why: 'The office depends on “something that prices”, not on today’s rules.', how: 'TicketOffice receives a FeePolicy in its constructor.' },
    { src: 'const hours = Math.max(1, Math.ceil((outAt - ticket.inAt) / 60));', what: 'Started hours, at least one.', why: 'This is the stated rule: 61 minutes is two hours, 0 minutes is one.', how: 'Times are minutes since opening; ceil rounds up partial hours.' },
    { src: "if (!this.spaces.take(type)) return `refused: no ${type} space`;", what: 'No ticket without a free space.', why: 'A ticket promises a space; issuing one without it breaks the promise.', how: 'take() decrements only when a space is free.' },
    { src: 'if (ticket.closed) throw new Error(`Ticket ${id} already closed`);', what: 'A ticket can be paid once.', why: 'Double payment or double release of a space corrupts the counts.', how: 'closed is set in one private method.' },
    { src: 'private close(ticket: Ticket, amount: number): string {', what: 'One place closes tickets for both normal and lost exits.', why: 'Closing and releasing the space must always happen together.', how: 'exit() and lost() both call it with their amount.' },
  ],
  sample: [open, { op: 'enter', plate: 'KA01', type: 'car', at: 0 }, { op: 'exit', ticket: 'T1', at: 125 }],
  cases: [
    { name: 'two hours five minutes is three hours', kind: 'example', input: [open, { op: 'enter', plate: 'KA01', type: 'car', at: 0 }, { op: 'exit', ticket: 'T1', at: 125 }], expected: ['open', 'ticket T1 for KA01 (car)', 'T1 paid 60'], why: 'Started hours round up.' },
    { name: 'zero minutes is one hour', kind: 'edge', input: [open, { op: 'enter', plate: 'TR9', type: 'truck', at: 10 }, { op: 'exit', ticket: 'T1', at: 10 }], expected: ['open', 'ticket T1 for TR9 (truck)', 'T1 paid 50'], why: 'Minimum one hour.' },
    { name: 'full, then space frees', kind: 'failure', input: [open, { op: 'enter', plate: 'B1', type: 'bike', at: 0 }, { op: 'enter', plate: 'B2', type: 'bike', at: 5 }, { op: 'exit', ticket: 'T1', at: 30 }, { op: 'enter', plate: 'B2', type: 'bike', at: 31 }], expected: ['open', 'ticket T1 for B1 (bike)', 'refused: no bike space', 'T1 paid 10', 'ticket T2 for B2 (bike)'], why: 'A refused entry issues no ticket; an exit frees the space.' },
    { name: 'lost ticket', kind: 'example', input: [open, { op: 'enter', plate: 'KA02', type: 'car', at: 0 }, { op: 'lost', plate: 'KA02' }], expected: ['open', 'ticket T1 for KA02 (car)', 'lost ticket for KA02: T1 paid 200'], why: 'Flat penalty, found by plate.' },
  ],
  invalid: [
    { name: 'pay twice', input: [open, { op: 'enter', plate: 'A', type: 'car', at: 0 }, { op: 'exit', ticket: 'T1', at: 10 }, { op: 'exit', ticket: 'T1', at: 20 }], error: 'already closed', why: 'Closed tickets stay closed.' },
    { name: 'unknown ticket', input: [open, { op: 'exit', ticket: 'T7', at: 1 }], error: 'Unknown ticket', why: 'Only issued tickets exist.' },
    { name: 'time travel', input: [open, { op: 'enter', plate: 'A', type: 'car', at: 50 }, { op: 'exit', ticket: 'T1', at: 10 }], error: 'before entry', why: 'Exit cannot precede entry.' },
  ],
  edgeCases: ['Exit at the same minute as entry.', 'Exactly 60 minutes (one hour, not two).', 'Lost ticket for a plate with no open ticket.', 'A type with zero capacity.'],
  extensions: ['Weekend or night pricing as another FeePolicy.', 'Pay at a kiosk before exit, with a grace period to leave.', 'Monthly passes that skip pricing.'],
  alternatives: [
    { name: 'Pricing inside Ticket', tradeoff: 'Fewer classes; every rule change edits the ticket.' },
    { name: 'Lookup table of fees by duration band', tradeoff: 'Easy for operators to edit; less flexible than code.' },
  ],
  tradeoffs: [
    { decision: 'Lost-ticket lookup', chose: 'Scan open tickets by plate', gaveUp: 'An index by plate (needed only at scale).' },
    { decision: 'Spaces', chose: 'Counts per type', gaveUp: 'Knowing which exact spot a car is in.' },
  ],
  hints: ['What must be true before a ticket is issued?', 'Which part of the rules changes most often? Keep it out of the ticket logic.', 'Put pricing behind an interface and make closing a ticket one private method that also frees the space.'],
  rubric: [
    { dimension: 'Pricing isolation', weak: 'Fees computed inline.', solid: 'A pricing method.', strong: 'A swappable policy object.' },
    { dimension: 'Invariants', weak: 'Tickets can be paid twice.', solid: 'Closed flag.', strong: 'Close and release happen in one place.' },
    { dimension: 'Rounding rules', weak: 'Unstated.', solid: 'Stated.', strong: 'Stated and tested at boundaries (0, 60, 61).' },
    { dimension: 'Errors', weak: 'Crashes.', solid: 'Errors for bad input.', strong: 'Business refusals as results; bad input as errors.' },
  ],
  requirementChanges: [
    { change: 'Electric cars get the first hour free.', impact: 'Pricing only.', response: 'A new policy, or a decorator around HourlyFee that subtracts one hour for EVs.' },
    { change: 'Drivers pay at a kiosk and have 15 minutes to leave.', impact: 'Ticket gains a paid-at time; exit checks the grace period.', response: 'Split pay() from exit(); exit charges only the time after the grace period.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'A bike enters at 0 and leaves at 61. What is paid?', options: ['10', '20', '11'], answer: 1, why: '61 minutes is two started hours × 10.' },
    { competency: 'conceptual', prompt: 'Why is FeePolicy an interface?', options: ['Interfaces are faster', 'So pricing rules can change without editing ticket handling', 'TypeScript requires it'], answer: 1, why: 'Strategy isolates the part that varies.' },
    { competency: 'diagnostic', prompt: 'Counts go negative after some exits. What is the likely bug?', answer: 'A ticket closed twice released its space twice — the closed check or the single close path is missing.', why: 'Linking a symptom to a missing invariant.' },
  ],
};
