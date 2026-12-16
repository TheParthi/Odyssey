import { lldCredit, t, type LldProblem } from '../types.js';

export type AtmOp =
  | { readonly op: 'load'; readonly notes: Readonly<Record<string, number>> }
  | { readonly op: 'account'; readonly card: string; readonly pin: string; readonly balance: number }
  | { readonly op: 'insert'; readonly card: string }
  | { readonly op: 'pin'; readonly pin: string }
  | { readonly op: 'withdraw'; readonly amount: number }
  | { readonly op: 'balance' }
  | { readonly op: 'eject' };

const DENOMINATIONS = [2000, 500, 100] as const;
const MAX_PIN_TRIES = 3;

class Account {
  blocked = false;
  constructor(readonly card: string, readonly pin: string, public balance: number) {}
}

class BankService {
  private readonly accounts = new Map<string, Account>();
  open(a: Account): void {
    if (this.accounts.has(a.card)) throw new Error(`Card ${a.card} already exists`);
    this.accounts.set(a.card, a);
  }
  find(card: string): Account | null {
    return this.accounts.get(card) ?? null;
  }
}

class CashDispenser {
  private readonly count = new Map<number, number>(DENOMINATIONS.map((d) => [d, 0]));
  load(notes: Readonly<Record<string, number>>): void {
    for (const d of DENOMINATIONS) {
      const n = notes[String(d)] ?? 0;
      if (!Number.isInteger(n) || n < 0) throw new Error('Note counts must be whole numbers, not negative');
      this.count.set(d, (this.count.get(d) ?? 0) + n);
    }
  }
  /** Largest notes first, limited by what is in the machine. Null when the exact amount cannot be made. */
  plan(amount: number): Map<number, number> | null {
    const take = new Map<number, number>();
    let left = amount;
    for (const d of DENOMINATIONS) {
      const n = Math.min(Math.floor(left / d), this.count.get(d) ?? 0);
      if (n > 0) take.set(d, n);
      left -= n * d;
    }
    return left === 0 ? take : null;
  }
  dispense(plan: Map<number, number>): string {
    for (const [d, n] of plan) this.count.set(d, (this.count.get(d) ?? 0) - n);
    return [...plan].map(([d, n]) => `${String(n)}×${String(d)}`).join(' ');
  }
}

interface AtmState {
  insert(atm: Atm, card: string): string;
  pin(atm: Atm, pin: string): string;
  withdraw(atm: Atm, amount: number): string;
  balance(atm: Atm): string;
  eject(atm: Atm): string;
}

class IdleState implements AtmState {
  insert(atm: Atm, card: string): string {
    const account = atm.bank.find(card);
    if (account === null) return 'refused: card not recognised';
    if (account.blocked) return 'refused: card blocked';
    atm.account = account;
    atm.tries = 0;
    atm.state = CARD_IN;
    return `card ${card} inserted`;
  }
  pin(): string {
    return 'refused: insert card first';
  }
  withdraw(): string {
    return 'refused: insert card first';
  }
  balance(): string {
    return 'refused: insert card first';
  }
  eject(): string {
    return 'no card';
  }
}

class CardInsertedState implements AtmState {
  insert(): string {
    return 'refused: card already inserted';
  }
  pin(atm: Atm, pin: string): string {
    const account = atm.current();
    if (pin === account.pin) {
      atm.state = AUTHENTICATED;
      return 'PIN accepted';
    }
    atm.tries += 1;
    if (atm.tries < MAX_PIN_TRIES) return `wrong PIN (${String(MAX_PIN_TRIES - atm.tries)} left)`;
    account.blocked = true;
    atm.reset();
    return 'card retained';
  }
  withdraw(): string {
    return 'refused: enter PIN first';
  }
  balance(): string {
    return 'refused: enter PIN first';
  }
  eject(atm: Atm): string {
    atm.reset();
    return 'card ejected';
  }
}

class AuthenticatedState implements AtmState {
  insert(): string {
    return 'refused: card already inserted';
  }
  pin(): string {
    return 'PIN already accepted';
  }
  withdraw(atm: Atm, amount: number): string {
    if (amount % 100 !== 0) return 'refused: amount must be a multiple of 100';
    const account = atm.current();
    if (amount > account.balance) return 'refused: insufficient funds';
    // Plan the notes before touching the balance, so a failure leaves the account unchanged.
    const plan = atm.cash.plan(amount);
    if (plan === null) return `refused: cannot dispense ${String(amount)}`;
    account.balance -= amount;
    return `dispensed ${atm.cash.dispense(plan)}`;
  }
  balance(atm: Atm): string {
    return `balance ${String(atm.current().balance)}`;
  }
  eject(atm: Atm): string {
    atm.reset();
    return 'card ejected';
  }
}

const IDLE: AtmState = new IdleState();
const CARD_IN: AtmState = new CardInsertedState();
const AUTHENTICATED: AtmState = new AuthenticatedState();

class Atm {
  state: AtmState = IDLE;
  account: Account | null = null;
  tries = 0;
  constructor(readonly bank: BankService, readonly cash: CashDispenser) {}
  current(): Account {
    if (this.account === null) throw new Error('No card in the machine');
    return this.account;
  }
  reset(): void {
    this.account = null;
    this.tries = 0;
    this.state = IDLE;
  }
}

function simulate(ops: ReadonlyArray<AtmOp>): string[] {
  const bank = new BankService();
  const atm = new Atm(bank, new CashDispenser());
  return ops.map((o) => {
    switch (o.op) {
      case 'load':
        atm.cash.load(o.notes);
        return 'cash loaded';
      case 'account':
        bank.open(new Account(o.card, o.pin, o.balance));
        return `account ${o.card}`;
      case 'insert':
        return atm.state.insert(atm, o.card);
      case 'pin':
        return atm.state.pin(atm, o.pin);
      case 'withdraw':
        if (!Number.isInteger(o.amount) || o.amount <= 0) throw new Error('Amount must be a positive whole number');
        return atm.state.withdraw(atm, o.amount);
      case 'balance':
        return atm.state.balance(atm);
      case 'eject':
        return atm.state.eject(atm);
    }
  });
}

const source = { number: 11, title: 'ATM', level: 'Intermediate', origin: 'owner-brief' } as const;
const setup: ReadonlyArray<AtmOp> = [
  { op: 'load', notes: { '2000': 2, '500': 2, '100': 5 } },
  { op: 'account', card: '1111', pin: '1234', balance: 10000 },
];
const setupOut = ['cash loaded', 'account 1111'];
const login: ReadonlyArray<AtmOp> = [{ op: 'insert', card: '1111' }, { op: 'pin', pin: '1234' }];
const loginOut = ['card 1111 inserted', 'PIN accepted'];

export const l11: LldProblem<ReadonlyArray<AtmOp>, string[]> = {
  id: 'lld-11',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — ATM', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/atm.md' },
    { label: 'Grokking OOD (tssovi) — Design an ATM', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-an-atm.md' },
    { label: 'techinterview.org — LLD ATM machine', url: 'https://techinterview.org/lld-atm-machine/' },
  ]),
  statement:
    'Design the software of a cash machine: a customer inserts a card, enters a PIN (three wrong attempts retain and block the card), checks the balance and withdraws cash in multiples of 100, paid from a limited stock of 2000, 500 and 100 notes. A withdrawal either fully succeeds or changes nothing.',
  functional: ['Insert card, enter PIN, eject card.', 'Block the card after three wrong PINs.', 'Show balance; withdraw multiples of 100.', 'Dispense from limited notes, largest first.'],
  nonFunctional: ['Never debit without dispensing, never dispense without debiting.', 'Each button’s meaning depends only on the machine’s state.'],
  clarifying: [
    { question: 'Denominations?', assumption: '2000, 500, 100, each with a limited count.' },
    { question: 'What if the exact amount cannot be made?', assumption: 'Refuse; nothing changes.' },
    { question: 'Daily limits, deposits?', assumption: 'Not in this version (see requirement changes).' },
  ],
  entities: [
    { name: 'Atm', responsibility: 'Context: holds current state, card session and devices.' },
    { name: 'AtmState', responsibility: 'What each button does in one state.' },
    { name: 'IdleState', responsibility: 'No card: accepts a recognised, unblocked card.' },
    { name: 'CardInsertedState', responsibility: 'Checks PINs and counts failures.' },
    { name: 'AuthenticatedState', responsibility: 'Balance and withdrawals.' },
    { name: 'CashDispenser', responsibility: 'Note stock; plans and dispenses exact amounts.' },
    { name: 'BankService', responsibility: 'Finds accounts by card.' },
    { name: 'Account', responsibility: 'PIN, balance, blocked flag.' },
  ],
  relationships: [
    { from: 'Atm', to: 'AtmState', kind: 'association', multiplicity: '1 → 1 (current)', why: 'Behaviour is delegated to the current state.' },
    { from: 'IdleState', to: 'AtmState', kind: 'realization', multiplicity: '', why: 'One state of the machine.' },
    { from: 'CardInsertedState', to: 'AtmState', kind: 'realization', multiplicity: '', why: 'One state of the machine.' },
    { from: 'AuthenticatedState', to: 'AtmState', kind: 'realization', multiplicity: '', why: 'One state of the machine.' },
    { from: 'Atm', to: 'CashDispenser', kind: 'composition', multiplicity: '1 → 1', why: 'The dispenser is part of the machine.' },
    { from: 'Atm', to: 'BankService', kind: 'association', multiplicity: '1 → 1', why: 'The bank is outside the machine.' },
    { from: 'BankService', to: 'Account', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Accounts live at the bank.' },
  ],
  model: {
    types: [
      t('atm', 'Atm', 'class', ['current:session', 'reset:session'], [['state', 'st'], ['cash', 'cash'], ['bank', 'bank'], ['account', 'acct']]),
      t('st', 'AtmState', 'interface', ['insert:ui', 'pin:ui', 'withdraw:ui', 'balance:ui', 'eject:ui']),
      t('idle', 'IdleState', 'class', ['insert:ui', 'pin:ui', 'withdraw:ui', 'balance:ui', 'eject:ui'], [], ['st']),
      t('card', 'CardInsertedState', 'class', ['insert:ui', 'pin:ui', 'withdraw:ui', 'balance:ui', 'eject:ui'], [], ['st']),
      t('auth', 'AuthenticatedState', 'class', ['insert:ui', 'pin:ui', 'withdraw:ui', 'balance:ui', 'eject:ui'], [], ['st']),
      t('cash', 'CashDispenser', 'class', ['load:cash', 'plan:cash', 'dispense:cash']),
      t('bank', 'BankService', 'class', ['open:accounts', 'find:accounts'], [['accounts', 'acct']]),
      t('acct', 'Account', 'class', ['balance:accounts']),
    ],
  },
  patterns: [
    { name: 'State', where: 'AtmState and its three states', why: 'Every button has a different meaning per state; one class per state keeps each meaning in one place.' },
    { name: 'Plan-then-commit', where: 'CashDispenser.plan before debiting', why: 'Checking that the notes exist before changing anything makes the withdrawal all-or-nothing.' },
  ],
  simulate,
  code: [
    { src: '/** Largest notes first, limited by what is in the machine. Null when the exact amount cannot be made. */', what: 'Greedy note selection with stock limits.', why: 'Customers prefer fewer notes; stock is finite.', how: 'Takes as many of each denomination as fit, then checks nothing is left.', alternative: 'A bounded search can find combinations greedy misses with unusual denominations.' },
    { src: 'if (atm.tries < MAX_PIN_TRIES) return `wrong PIN (${String(MAX_PIN_TRIES - atm.tries)} left)`;', what: 'Counts PIN failures within one card session.', why: 'Limits guessing.', how: 'The third failure blocks the account and resets the machine.' },
    { src: "return 'refused: enter PIN first';", what: 'Withdrawals refused before authentication.', why: 'The state, not an if-check in each method, decides.', how: 'CardInsertedState simply has no withdrawal behaviour.' },
    { src: '// Plan the notes before touching the balance, so a failure leaves the account unchanged.', what: 'All checks before any change.', why: 'Debiting then failing to dispense would lose the customer’s money.', how: 'Debit and dispense happen only after a successful plan.' },
    { src: 'const AUTHENTICATED: AtmState = new AuthenticatedState();', what: 'Shared state instances.', why: 'States keep no data; session data lives on the Atm.', how: 'Transitions assign one of three constants.' },
  ],
  sample: [...setup, ...login, { op: 'withdraw', amount: 4600 }, { op: 'balance' }],
  cases: [
    { name: 'withdraw and check balance', kind: 'example', input: [...setup, ...login, { op: 'withdraw', amount: 4600 }, { op: 'balance' }, { op: 'eject' }], expected: [...setupOut, ...loginOut, 'dispensed 2×2000 1×500 1×100', 'balance 5400', 'card ejected'], why: 'Largest notes first.' },
    { name: 'limits of the machine and the account', kind: 'edge', input: [...setup, { op: 'insert', card: '1111' }, { op: 'withdraw', amount: 100 }, { op: 'pin', pin: '1234' }, { op: 'withdraw', amount: 700 }, { op: 'withdraw', amount: 15000 }, { op: 'withdraw', amount: 250 }, { op: 'withdraw', amount: 5000 }, { op: 'balance' }], expected: [...setupOut, 'card 1111 inserted', 'refused: enter PIN first', 'PIN accepted', 'dispensed 1×500 2×100', 'refused: insufficient funds', 'refused: amount must be a multiple of 100', 'refused: cannot dispense 5000', 'balance 9300'], why: 'After 700, the machine holds 4 800 in notes; 5 000 cannot be made and the balance is untouched.' },
    { name: 'three wrong PINs block the card', kind: 'failure', input: [...setup, { op: 'insert', card: '1111' }, { op: 'pin', pin: '0000' }, { op: 'pin', pin: '1111' }, { op: 'pin', pin: '2222' }, { op: 'insert', card: '1111' }, { op: 'insert', card: '9999' }], expected: [...setupOut, 'card 1111 inserted', 'wrong PIN (2 left)', 'wrong PIN (1 left)', 'card retained', 'refused: card blocked', 'refused: card not recognised'], why: 'Brute-force protection.' },
  ],
  invalid: [
    { name: 'negative withdrawal', input: [...setup, ...login, { op: 'withdraw', amount: -100 }], error: 'Amount must be', why: 'Validated at the keypad.' },
    { name: 'negative notes', input: [{ op: 'load', notes: { '500': -1 } }], error: 'Note counts', why: 'Loading cannot remove notes.' },
    { name: 'duplicate card', input: [...setup, { op: 'account', card: '1111', pin: '0', balance: 0 }], error: 'already exists', why: 'Cards are unique.' },
  ],
  edgeCases: ['Withdrawing the entire balance.', 'Enough money in the account but not the right notes.', 'Ejecting before entering a PIN.', 'A correct PIN after two wrong ones.'],
  extensions: ['Daily withdrawal limit per card.', 'Deposits with note counting.', 'Receipts and a transaction log.'],
  alternatives: [
    { name: 'Boolean flags (cardIn, authenticated) with if-checks', tradeoff: 'Fewer classes; every method repeats the same checks and new states multiply them.' },
    { name: 'Dynamic-programming note selection', tradeoff: 'Finds solutions greedy misses for non-canonical denominations; more code.' },
  ],
  tradeoffs: [
    { decision: 'Note selection', chose: 'Greedy with limits', gaveUp: 'Guaranteed success for every denomination set.' },
    { decision: 'Bank interaction', chose: 'Synchronous in-process', gaveUp: 'Realistic network failures (see requirement changes).' },
  ],
  hints: ['List what each button should do before and after the PIN.', 'What must be checked before the balance changes?', 'State classes for Idle / Card in / Authenticated; plan notes first, then debit, then dispense.'],
  rubric: [
    { dimension: 'States', weak: 'Flags.', solid: 'Enum.', strong: 'State pattern with clear transitions.' },
    { dimension: 'Atomicity', weak: 'Debit first.', solid: 'Checks first.', strong: 'Plan-then-commit stated and tested.' },
    { dimension: 'Security', weak: 'Unlimited PIN tries.', solid: 'Counter.', strong: 'Block persists on the account across sessions.' },
    { dimension: 'Cash', weak: 'Infinite money.', solid: 'Counts.', strong: 'Exact-amount planning with limits.' },
  ],
  requirementChanges: [
    { change: 'The bank link can fail after the debit is requested.', impact: 'Debit and dispense are in different systems.', response: 'Reserve funds first, dispense, then confirm; on dispense failure, release the reservation (a two-step protocol with idempotent ids).' },
    { change: 'Daily limit of 20 000 per card.', impact: 'A per-day counter on the account.', response: 'Account tracks withdrawn-today; AuthenticatedState checks it before planning notes.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Notes 2000×1, 500×0, 100×3. Withdraw 2500?', options: ['dispensed 1×2000 5×100', 'refused: cannot dispense 2500', 'dispensed 1×2000 3×100'], answer: 1, why: 'Only 2300 can be made exactly from what is loaded.' },
    { competency: 'conceptual', prompt: 'Why plan the notes before debiting?', answer: 'If the debit happened first and the machine then lacked notes, the customer would lose money; planning first makes the operation all-or-nothing.', why: 'Atomicity.' },
  ],
};
