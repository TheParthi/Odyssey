import { lldCredit, t, type LldProblem } from '../types.js';

export type VendOp =
  | { readonly op: 'stock'; readonly code: string; readonly name: string; readonly price: number; readonly qty: number }
  | { readonly op: 'insert'; readonly coin: number }
  | { readonly op: 'select'; readonly code: string }
  | { readonly op: 'cancel' };

/** Accepted coins, in cents. */
const COINS: ReadonlySet<number> = new Set([5, 10, 25, 100]);

class Slot {
  constructor(readonly name: string, readonly price: number, public qty: number) {}
}

class Inventory {
  private readonly slots = new Map<string, Slot>();
  stock(code: string, name: string, price: number, qty: number): void {
    if (price <= 0 || qty < 0) throw new Error(`Invalid stock for ${code}: price must be positive and quantity not negative`);
    this.slots.set(code, new Slot(name, price, qty));
  }
  find(code: string): Slot {
    const slot = this.slots.get(code);
    if (slot === undefined) throw new Error(`Unknown product code ${code}`);
    return slot;
  }
}

interface MachineState {
  insert(m: VendingMachine, coin: number): string;
  select(m: VendingMachine, code: string): string;
  cancel(m: VendingMachine): string;
}

class IdleState implements MachineState {
  insert(m: VendingMachine, coin: number): string {
    m.balance += coin;
    m.state = HAS_MONEY;
    return `balance ${String(m.balance)}`;
  }
  select(): string {
    return 'refused: insert money first';
  }
  cancel(): string {
    return 'nothing to return';
  }
}

class HasMoneyState implements MachineState {
  insert(m: VendingMachine, coin: number): string {
    m.balance += coin;
    return `balance ${String(m.balance)}`;
  }
  select(m: VendingMachine, code: string): string {
    const slot = m.inventory.find(code);
    if (slot.qty === 0) return `refused: ${slot.name} sold out`;
    if (m.balance < slot.price) return `refused: need ${String(slot.price - m.balance)} more`;
    slot.qty -= 1;
    const change = m.balance - slot.price;
    m.balance = 0;
    m.state = IDLE;
    return `dispensed ${slot.name}, change ${String(change)}`;
  }
  cancel(m: VendingMachine): string {
    const back = m.balance;
    m.balance = 0;
    m.state = IDLE;
    return `returned ${String(back)}`;
  }
}

const IDLE: MachineState = new IdleState();
const HAS_MONEY: MachineState = new HasMoneyState();

class VendingMachine {
  state: MachineState = IDLE;
  balance = 0;
  readonly inventory = new Inventory();
  insert(coin: number): string {
    if (!COINS.has(coin)) throw new Error(`Coin ${String(coin)} not accepted`);
    return this.state.insert(this, coin);
  }
  select(code: string): string {
    return this.state.select(this, code);
  }
  cancel(): string {
    return this.state.cancel(this);
  }
}

function simulate(ops: ReadonlyArray<VendOp>): string[] {
  const m = new VendingMachine();
  return ops.map((o) => {
    switch (o.op) {
      case 'stock':
        m.inventory.stock(o.code, o.name, o.price, o.qty);
        return `stocked ${o.code}`;
      case 'insert':
        return m.insert(o.coin);
      case 'select':
        return m.select(o.code);
      case 'cancel':
        return m.cancel();
    }
  });
}

const source = { number: 1, title: 'Vending Machine', level: 'Beginner', origin: 'owner-brief' } as const;
const chips: VendOp = { op: 'stock', code: 'A1', name: 'Chips', price: 65, qty: 1 };

export const l01: LldProblem<ReadonlyArray<VendOp>, string[]> = {
  id: 'lld-01',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Vending Machine', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/vending-machine.md' },
    { label: 'GeeksforGeeks — Vending machine LLD', url: 'https://www.geeksforgeeks.org/?p=1126608' },
  ]),
  statement:
    'Design the software for a coin-operated snack machine. An operator stocks products in coded slots with prices; a customer inserts coins, picks a code, and gets the product and change — or a clear refusal — and can cancel to get their money back at any point before a sale.',
  functional: ['Operator stocks a slot with a product, price and quantity.', 'Customer inserts accepted coins; balance accumulates.', 'Selecting a code dispenses and returns change when paid enough.', 'Cancel returns the whole balance.'],
  nonFunctional: ['Never dispense without full payment and never lose a customer’s money.', 'Adding a new machine mode (e.g. maintenance) should not mean editing every method.'],
  clarifying: [
    { question: 'Which coins?', assumption: '5, 10, 25 and 100 cents; anything else is rejected.' },
    { question: 'Change availability?', assumption: 'Unlimited change in this version (a requirement change below removes that).' },
    { question: 'One product per transaction?', assumption: 'Yes; the balance resets after a sale.' },
  ],
  entities: [
    { name: 'VendingMachine', responsibility: 'Front panel: validates coins and delegates every action to its current state.' },
    { name: 'MachineState', responsibility: 'What insert, select and cancel mean in one mode of the machine.' },
    { name: 'IdleState', responsibility: 'No money inserted: accepts coins, refuses selection.' },
    { name: 'HasMoneyState', responsibility: 'Money inserted: sells, refuses with a reason, or refunds.' },
    { name: 'Inventory', responsibility: 'Owns slots and finds one by code.' },
    { name: 'Slot', responsibility: 'One product’s name, price and remaining quantity.' },
  ],
  relationships: [
    { from: 'VendingMachine', to: 'MachineState', kind: 'association', multiplicity: '1 → 1 (current)', why: 'The machine behaves according to exactly one state at a time.' },
    { from: 'IdleState', to: 'MachineState', kind: 'realization', multiplicity: '', why: 'Each mode implements the same three actions differently.' },
    { from: 'HasMoneyState', to: 'MachineState', kind: 'realization', multiplicity: '', why: 'Each mode implements the same three actions differently.' },
    { from: 'VendingMachine', to: 'Inventory', kind: 'composition', multiplicity: '1 → 1', why: 'The inventory exists only inside its machine.' },
    { from: 'Inventory', to: 'Slot', kind: 'composition', multiplicity: '1 → 0..*', why: 'Slots belong to one inventory and are keyed by code.' },
  ],
  model: {
    types: [
      t('vm', 'VendingMachine', 'class', ['insert:panel', 'select:panel', 'cancel:panel'], [['state', 'st'], ['inventory', 'inv']]),
      t('st', 'MachineState', 'interface', ['insert:mode', 'select:mode', 'cancel:mode']),
      t('idle', 'IdleState', 'class', ['insert:mode', 'select:mode', 'cancel:mode'], [], ['st']),
      t('has', 'HasMoneyState', 'class', ['insert:mode', 'select:mode', 'cancel:mode'], [], ['st']),
      t('inv', 'Inventory', 'class', ['stock:stock', 'find:stock'], [['slots', 'slot']]),
      t('slot', 'Slot', 'class', ['qty:stock']),
    ],
  },
  patterns: [
    { name: 'State', where: 'MachineState with IdleState and HasMoneyState', why: 'The same button means different things in different modes; one class per mode replaces a switch on a mode flag inside every method.' },
    { name: 'Shared (flyweight) state objects', where: 'IDLE and HAS_MONEY constants', why: 'The states hold no data of their own, so one instance of each serves every machine.' },
  ],
  simulate,
  code: [
    { src: 'const COINS: ReadonlySet<number> = new Set([5, 10, 25, 100]);', what: 'The accepted coin values in cents.', why: 'Integers in cents avoid floating-point rounding with money.', how: 'insert() checks membership before anything else happens.' },
    { src: 'interface MachineState {', what: 'The contract every mode implements: insert, select, cancel.', why: 'The machine can hold "a state" without knowing which one, so new modes plug in.', how: 'Each method receives the machine so a state can change its balance and its state.' },
    { src: "return 'refused: insert money first';", what: 'Selecting with no money is refused in the idle state.', why: 'The idle mode never needs to look at the inventory.', how: 'The refusal is a normal result, not an error: the customer did nothing invalid.' },
    { src: "if (slot.qty === 0) return `refused: ${slot.name} sold out`;", what: 'Sold-out check before the payment check.', why: 'Telling someone to insert more money for a sold-out item would waste their coins.', how: 'Quantity lives on the slot; the state only reads it.' },
    { src: 'const change = m.balance - slot.price;', what: 'Change is whatever was paid above the price.', why: 'The whole balance is consumed by one sale, so change is simply the difference.', how: 'Balance resets to 0 and the machine returns to IDLE straight after.', alternative: 'With limited coins, change-making becomes its own class (see requirement changes).' },
    { src: "if (!COINS.has(coin)) throw new Error(`Coin ${String(coin)} not accepted`);", what: 'A bad coin is rejected at the panel before any state sees it.', why: 'Validation common to every state belongs in one place.', how: 'Throws, so the script is refused as invalid input.' },
  ],
  sample: [chips, { op: 'insert', coin: 25 }, { op: 'insert', coin: 25 }, { op: 'insert', coin: 25 }, { op: 'select', code: 'A1' }],
  cases: [
    { name: 'exact flow with change', kind: 'example', input: [chips, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }], expected: ['stocked A1', 'balance 100', 'dispensed Chips, change 35'], why: 'The basic sale.' },
    { name: 'not enough money, then more', kind: 'example', input: [chips, { op: 'insert', coin: 25 }, { op: 'select', code: 'A1' }, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }], expected: ['stocked A1', 'balance 25', 'refused: need 40 more', 'balance 125', 'dispensed Chips, change 60'], why: 'A refusal keeps the balance.' },
    { name: 'select before paying', kind: 'edge', input: [chips, { op: 'select', code: 'A1' }, { op: 'cancel' }], expected: ['stocked A1', 'refused: insert money first', 'nothing to return'], why: 'Idle-state behaviour.' },
    { name: 'sold out keeps money, cancel refunds', kind: 'failure', input: [chips, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }, { op: 'cancel' }], expected: ['stocked A1', 'balance 100', 'dispensed Chips, change 35', 'balance 100', 'refused: Chips sold out', 'returned 100'], why: 'The customer must be able to recover money when the product is gone.' },
  ],
  invalid: [
    { name: 'foreign coin', input: [{ op: 'insert', coin: 3 }], error: 'not accepted', why: 'Coins are validated at the panel.' },
    { name: 'unknown code', input: [{ op: 'insert', coin: 25 }, { op: 'select', code: 'Z9' }], error: 'Unknown product code', why: 'A code that is not on the machine is a broken request.' },
    { name: 'free product', input: [{ op: 'stock', code: 'A1', name: 'X', price: 0, qty: 1 }], error: 'price must be positive', why: 'Stocking rules are checked by the inventory.' },
  ],
  edgeCases: ['Cancel with no money inserted.', 'Exact payment (change 0).', 'Selecting a sold-out item after paying.', 'Several coins before one selection.'],
  extensions: ['Maintenance mode that refuses customers (a third state).', 'Card payments behind a Payment interface.', 'Sales report per slot.'],
  alternatives: [
    { name: 'Enum mode + switch in each method', tradeoff: 'Less code for two modes; every new mode touches every method.' },
    { name: 'Table-driven state machine', tradeoff: 'Transitions visible as data; behaviour per state is harder to express.' },
  ],
  tradeoffs: [
    { decision: 'Where coin validation lives', chose: 'VendingMachine', gaveUp: 'States that could accept different coins per mode.' },
    { decision: 'Refusals', chose: 'Returned as results', gaveUp: 'Exceptions for business outcomes.' },
  ],
  hints: ['What does pressing “select” mean before any coin is inserted?', 'List the modes the machine can be in, and what each button does in each.', 'Give each mode its own class implementing one interface; the machine holds the current one.'],
  rubric: [
    { dimension: 'Modes', weak: 'Flags and if-chains everywhere.', solid: 'An explicit state enum.', strong: 'State pattern with clear transitions.' },
    { dimension: 'Money safety', weak: 'Balance can be lost.', solid: 'Refunds on cancel.', strong: 'Every path either sells or keeps/returns the balance.' },
    { dimension: 'Responsibilities', weak: 'One god class.', solid: 'Inventory separated.', strong: 'Inventory, states and panel each with one reason to change.' },
    { dimension: 'Money representation', weak: 'Floating-point dollars.', solid: 'Integers.', strong: 'Integer cents with the reason stated.' },
  ],
  requirementChanges: [
    { change: 'The machine has a limited number of each coin for change.', impact: 'Sales may be impossible even when paid enough.', response: 'Add a CoinBox that computes change greedily and refuses the sale (keeping the balance) when exact change cannot be made.' },
    { change: 'Add a maintenance mode.', impact: 'All three actions behave differently.', response: 'A new MaintenanceState class; no existing state changes.' },
  ],
  assessment: [
    { competency: 'conceptual', prompt: 'Why is the sold-out check done before the money check?', options: ['Speed', 'So a customer is not asked to pay more for something unavailable', 'The compiler requires it'], answer: 1, why: 'Order of checks shapes the message a user acts on.' },
    { competency: 'predictive', prompt: 'Chips cost 65. Insert 25, 25, 10, then select. What is the result?', options: ['dispensed Chips, change 0', 'refused: need 5 more', 'refused: insert money first'], answer: 1, why: '60 < 65, so 5 more is needed.' },
    { competency: 'transfer', prompt: 'Name another device whose buttons change meaning by mode, and its states.', answer: 'A traffic light controller or a media player: playing, paused, stopped — the same button does different things in each.', why: 'Recognising the State pattern elsewhere.' },
  ],
};
