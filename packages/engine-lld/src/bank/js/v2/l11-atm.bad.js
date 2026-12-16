// Planted bug: the daily counter is never added to, so a card can withdraw past the limit in several smaller amounts.
// ATM (lld-11), v2: requirement change "Daily limit of 20 000 per card."
// The account counts what was withdrawn today; the day op starts a new day.
// The ATM's behaviour depends on its state: idle, card inserted, authenticated.

const DENOMINATIONS = [2000, 500, 100];
const MAX_PIN_TRIES = 3;
const DAILY_LIMIT = 20000;

class Account {
  constructor(card, pin, balance) {
    this.card = card;
    this.pin = pin;
    this.balance = balance;
    this.blocked = false;
    this.withdrawnToday = 0;
  }
}

class BankService {
  constructor() {
    this.accounts = new Map();
  }
  open(a) {
    if (this.accounts.has(a.card)) throw new Error(`Card ${a.card} already exists`);
    this.accounts.set(a.card, a);
  }
  newDay() {
    for (const a of this.accounts.values()) a.withdrawnToday = 0;
  }
  find(card) {
    return this.accounts.get(card) ?? null;
  }
}

class CashDispenser {
  constructor() {
    this.count = new Map(DENOMINATIONS.map((d) => [d, 0]));
  }
  load(notes) {
    for (const d of DENOMINATIONS) {
      const n = notes[String(d)] ?? 0;
      if (!Number.isInteger(n) || n < 0) throw new Error('Note counts must be whole numbers, not negative');
      this.count.set(d, (this.count.get(d) ?? 0) + n);
    }
  }
  plan(amount) {
    const take = new Map();
    let left = amount;
    for (const d of DENOMINATIONS) {
      const n = Math.min(Math.floor(left / d), this.count.get(d) ?? 0);
      if (n > 0) take.set(d, n);
      left -= n * d;
    }
    return left === 0 ? take : null;
  }
  dispense(plan) {
    for (const [d, n] of plan) this.count.set(d, (this.count.get(d) ?? 0) - n);
    return [...plan].map(([d, n]) => `${n}×${d}`).join(' ');
  }
}

class IdleState {
  insert(atm, card) {
    const account = atm.bank.find(card);
    if (account === null) return 'refused: card not recognised';
    if (account.blocked) return 'refused: card blocked';
    atm.account = account;
    atm.tries = 0;
    atm.state = CARD_IN;
    return `card ${card} inserted`;
  }
  pin() {
    return 'refused: insert card first';
  }
  withdraw() {
    return 'refused: insert card first';
  }
  balance() {
    return 'refused: insert card first';
  }
  eject() {
    return 'no card';
  }
}

class CardInsertedState {
  insert() {
    return 'refused: card already inserted';
  }
  pin(atm, pin) {
    const account = atm.current();
    if (pin === account.pin) {
      atm.state = AUTHENTICATED;
      return 'PIN accepted';
    }
    atm.tries += 1;
    if (atm.tries < MAX_PIN_TRIES) return `wrong PIN (${MAX_PIN_TRIES - atm.tries} left)`;
    account.blocked = true;
    atm.reset();
    return 'card retained';
  }
  withdraw() {
    return 'refused: enter PIN first';
  }
  balance() {
    return 'refused: enter PIN first';
  }
  eject(atm) {
    atm.reset();
    return 'card ejected';
  }
}

class AuthenticatedState {
  insert() {
    return 'refused: card already inserted';
  }
  pin() {
    return 'PIN already accepted';
  }
  withdraw(atm, amount) {
    if (amount % 100 !== 0) return 'refused: amount must be a multiple of 100';
    const account = atm.current();
    if (amount > account.balance) return 'refused: insufficient funds';
    if (account.withdrawnToday + amount > DAILY_LIMIT) return `refused: daily limit, ${DAILY_LIMIT - account.withdrawnToday} left today`;
    // Plan the notes before touching the balance, so a failure leaves the account unchanged.
    const plan = atm.cash.plan(amount);
    if (plan === null) return `refused: cannot dispense ${amount}`;
    account.balance -= amount;
    return `dispensed ${atm.cash.dispense(plan)}`;
  }
  balance(atm) {
    return `balance ${atm.current().balance}`;
  }
  eject(atm) {
    atm.reset();
    return 'card ejected';
  }
}

const IDLE = new IdleState();
const CARD_IN = new CardInsertedState();
const AUTHENTICATED = new AuthenticatedState();

class Atm {
  constructor(bank, cash) {
    this.bank = bank;
    this.cash = cash;
    this.state = IDLE;
    this.account = null;
    this.tries = 0;
  }
  current() {
    if (this.account === null) throw new Error('No card in the machine');
    return this.account;
  }
  reset() {
    this.account = null;
    this.tries = 0;
    this.state = IDLE;
  }
}

function simulate(script) {
  const bank = new BankService();
  const atm = new Atm(bank, new CashDispenser());
  return script.map((o) => {
    switch (o.op) {
      case 'load':
        atm.cash.load(o.notes);
        return 'cash loaded';
      case 'account':
        bank.open(new Account(o.card, o.pin, o.balance));
        return `account ${o.card}`;
      case 'day':
        bank.newDay();
        return 'new day';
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
