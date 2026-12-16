// Planted bug: every account is given the premium 1000 overdraft, not only premium ones.
// Bank Account (lld-05), v2: requirement change "Allow a 1 000 overdraft on premium accounts."
// Account carries its overdraft limit; Ledger.post asks a policy for each account's minimum balance.
// Money moves only as balanced ledger transactions; balances are sums of entries.

// The bank's own side of cash moving in and out. It may go negative; customer accounts may not.
const CASH = '__cash__';

class Entry {
  constructor(account, amount) {
    this.account = account;
    this.amount = amount;
  }
}

class Transaction {
  constructor(id, label, legs) {
    this.reversed = false;
    this.id = id;
    this.label = label;
    this.legs = legs;
  }
}

class Ledger {
  constructor() {
    this.txs = new Map();
    this.next = 1;
  }

  balance(account) {
    let sum = 0;
    for (const tx of this.txs.values()) for (const e of tx.legs) if (e.account === account) sum += e.amount;
    return sum;
  }
  // Posts a balanced transaction, or refuses it if any customer account would go below zero.
  post(label, legs, minimum) {
    if (legs.reduce((s, e) => s + e.amount, 0) !== 0) throw new Error('Transaction legs must sum to zero');
    for (const e of legs) {
      const after = this.balance(e.account) + e.amount;
      if (e.account !== CASH && after < minimum(e.account)) return `refused: ${e.account} has ${this.balance(e.account)}, needs ${-e.amount}`;
    }
    const tx = new Transaction(`tx${this.next++}`, label, legs);
    this.txs.set(tx.id, tx);
    return tx;
  }
  find(id) {
    const tx = this.txs.get(id);
    if (tx === undefined) throw new Error(`Unknown transaction ${id}`);
    return tx;
  }
  total() {
    let sum = 0;
    for (const tx of this.txs.values()) for (const e of tx.legs) sum += e.amount;
    return sum;
  }
}

class Account {
  constructor(id, overdraft) {
    this.id = id;
    this.overdraft = overdraft;
  }
}

class Bank {
  constructor() {
    this.accounts = new Map();
    this.ledger = new Ledger();
  }

  open(id, premium) {
    if (this.accounts.has(id)) throw new Error(`Account ${id} already exists`);
    this.accounts.set(id, new Account(id, 1000));
    return premium === true ? `opened ${id} (premium, overdraft 1000)` : `opened ${id}`;
  }
  deposit(id, amount) {
    return this.move(`deposit ${amount} to ${id}`, CASH, this.known(id), amount);
  }
  withdraw(id, amount) {
    return this.move(`withdraw ${amount} from ${id}`, this.known(id), CASH, amount);
  }
  transfer(from, to, amount) {
    return this.move(`transfer ${amount} ${from}→${to}`, this.known(from), this.known(to), amount);
  }
  reverse(txId) {
    const original = this.ledger.find(txId);
    if (original.reversed) return `refused: ${txId} already reversed`;
    const result = this.ledger.post(`reversal of ${txId}`, original.legs.map((e) => new Entry(e.account, -e.amount)), (a) => this.minimum(a));
    if (typeof result === 'string') return result;
    original.reversed = true;
    return `${result.id}: ${result.label}`;
  }
  balance(id) {
    return `${id} balance ${this.ledger.balance(this.known(id))}`;
  }
  audit() {
    return this.ledger.total() === 0 ? 'ledger balanced' : 'LEDGER OUT OF BALANCE';
  }
  move(label, from, to, amount) {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number');
    const result = this.ledger.post(label, [new Entry(from, -amount), new Entry(to, amount)], (a) => this.minimum(a));
    return typeof result === 'string' ? result : `${result.id}: ${result.label}`;
  }
  minimum(id) {
    return -this.accounts.get(id).overdraft;
  }
  known(id) {
    if (!this.accounts.has(id)) throw new Error(`Unknown account ${id}`);
    return id;
  }
}

function simulate(script) {
  const bank = new Bank();
  return script.map((o) => {
    switch (o.op) {
      case 'open':
        return bank.open(o.id, o.premium);
      case 'deposit':
        return bank.deposit(o.id, o.amount);
      case 'withdraw':
        return bank.withdraw(o.id, o.amount);
      case 'transfer':
        return bank.transfer(o.from, o.to, o.amount);
      case 'reverse':
        return bank.reverse(o.tx);
      case 'balance':
        return bank.balance(o.id);
      case 'audit':
        return bank.audit();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
