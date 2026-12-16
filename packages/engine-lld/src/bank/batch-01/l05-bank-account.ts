import { lldCredit, t, type LldProblem } from '../types.js';

export type BankOp =
  | { readonly op: 'open'; readonly id: string }
  | { readonly op: 'deposit'; readonly id: string; readonly amount: number }
  | { readonly op: 'withdraw'; readonly id: string; readonly amount: number }
  | { readonly op: 'transfer'; readonly from: string; readonly to: string; readonly amount: number }
  | { readonly op: 'reverse'; readonly tx: string }
  | { readonly op: 'balance'; readonly id: string }
  | { readonly op: 'audit' };

/** The bank's own side of cash moving in and out. It may go negative; customer accounts may not. */
const CASH = '__cash__';

class Entry {
  constructor(readonly account: string, readonly amount: number) {}
}

class Transaction {
  reversed = false;
  constructor(readonly id: string, readonly label: string, readonly legs: ReadonlyArray<Entry>) {}
}

class Ledger {
  private readonly txs = new Map<string, Transaction>();
  private next = 1;

  balance(account: string): number {
    let sum = 0;
    for (const tx of this.txs.values()) for (const e of tx.legs) if (e.account === account) sum += e.amount;
    return sum;
  }
  /** Posts a balanced transaction, or refuses it if any customer account would go below zero. */
  post(label: string, legs: ReadonlyArray<Entry>): Transaction | string {
    if (legs.reduce((s, e) => s + e.amount, 0) !== 0) throw new Error('Transaction legs must sum to zero');
    for (const e of legs) {
      const after = this.balance(e.account) + e.amount;
      if (e.account !== CASH && after < 0) return `refused: ${e.account} has ${String(this.balance(e.account))}, needs ${String(-e.amount)}`;
    }
    const tx = new Transaction(`tx${String(this.next++)}`, label, legs);
    this.txs.set(tx.id, tx);
    return tx;
  }
  find(id: string): Transaction {
    const tx = this.txs.get(id);
    if (tx === undefined) throw new Error(`Unknown transaction ${id}`);
    return tx;
  }
  total(): number {
    let sum = 0;
    for (const tx of this.txs.values()) for (const e of tx.legs) sum += e.amount;
    return sum;
  }
}

class Account {
  constructor(readonly id: string) {}
}

class Bank {
  private readonly accounts = new Map<string, Account>();
  private readonly ledger = new Ledger();

  open(id: string): string {
    if (this.accounts.has(id)) throw new Error(`Account ${id} already exists`);
    this.accounts.set(id, new Account(id));
    return `opened ${id}`;
  }
  deposit(id: string, amount: number): string {
    return this.move(`deposit ${String(amount)} to ${id}`, CASH, this.known(id), amount);
  }
  withdraw(id: string, amount: number): string {
    return this.move(`withdraw ${String(amount)} from ${id}`, this.known(id), CASH, amount);
  }
  transfer(from: string, to: string, amount: number): string {
    return this.move(`transfer ${String(amount)} ${from}→${to}`, this.known(from), this.known(to), amount);
  }
  reverse(txId: string): string {
    const original = this.ledger.find(txId);
    if (original.reversed) return `refused: ${txId} already reversed`;
    const result = this.ledger.post(`reversal of ${txId}`, original.legs.map((e) => new Entry(e.account, -e.amount)));
    if (typeof result === 'string') return result;
    original.reversed = true;
    return `${result.id}: ${result.label}`;
  }
  balance(id: string): string {
    return `${id} balance ${String(this.ledger.balance(this.known(id)))}`;
  }
  audit(): string {
    return this.ledger.total() === 0 ? 'ledger balanced' : 'LEDGER OUT OF BALANCE';
  }
  private move(label: string, from: string, to: string, amount: number): string {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number');
    const result = this.ledger.post(label, [new Entry(from, -amount), new Entry(to, amount)]);
    return typeof result === 'string' ? result : `${result.id}: ${result.label}`;
  }
  private known(id: string): string {
    if (!this.accounts.has(id)) throw new Error(`Unknown account ${id}`);
    return id;
  }
}

function simulate(ops: ReadonlyArray<BankOp>): string[] {
  const bank = new Bank();
  return ops.map((o) => {
    switch (o.op) {
      case 'open':
        return bank.open(o.id);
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
    }
  });
}

const source = { number: 5, title: 'Bank Account', level: 'Beginner', origin: 'owner-brief' } as const;
const ab: ReadonlyArray<BankOp> = [{ op: 'open', id: 'A' }, { op: 'open', id: 'B' }, { op: 'deposit', id: 'A', amount: 500 }, { op: 'transfer', from: 'A', to: 'B', amount: 200 }];
const abOut = ['opened A', 'opened B', 'tx1: deposit 500 to A', 'tx2: transfer 200 A→B'];

export const l05: LldProblem<ReadonlyArray<BankOp>, string[]> = {
  id: 'lld-05',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD bank account system', url: 'https://www.techinterview.org/post/3233464368/lld-bank-account-system/' }]),
  statement:
    'Design bank accounts that support deposits, withdrawals, transfers between accounts and reversal of a past transaction, where balances can always be explained: every movement is recorded, nothing is created or lost, and no customer account goes below zero.',
  functional: ['Open accounts.', 'Deposit, withdraw and transfer whole amounts.', 'Reverse a past transaction once.', 'Report a balance and audit that the books balance.'],
  nonFunctional: ['Every balance is derivable from recorded entries.', 'No overdrafts on customer accounts.', 'A transfer is all-or-nothing.'],
  clarifying: [
    { question: 'Store balances or derive them?', assumption: 'Derive from the ledger (cache later if needed).' },
    { question: 'Overdraft?', assumption: 'Not allowed.' },
    { question: 'Reversal of a reversal?', assumption: 'Not in this version; each transaction reverses at most once.' },
  ],
  entities: [
    { name: 'Bank', responsibility: 'Validates requests and turns them into balanced transactions.' },
    { name: 'Account', responsibility: 'Identity of a customer account.' },
    { name: 'Ledger', responsibility: 'Append-only store of transactions; computes balances; refuses overdrafts.' },
    { name: 'Transaction', responsibility: 'A labelled set of entries that sum to zero.' },
    { name: 'Entry', responsibility: 'One signed amount on one account.' },
  ],
  relationships: [
    { from: 'Bank', to: 'Ledger', kind: 'composition', multiplicity: '1 → 1', why: 'The bank owns its books.' },
    { from: 'Bank', to: 'Account', kind: 'composition', multiplicity: '1 → 0..*', why: 'Accounts are opened by the bank.' },
    { from: 'Ledger', to: 'Transaction', kind: 'composition', multiplicity: '1 → 0..*', why: 'Transactions are appended to one ledger.' },
    { from: 'Transaction', to: 'Entry', kind: 'composition', multiplicity: '1 → 2..*', why: 'Double entry: at least one debit and one credit.' },
  ],
  model: {
    types: [
      t('bank', 'Bank', 'class', ['open:banking', 'deposit:banking', 'withdraw:banking', 'transfer:banking', 'reverse:banking', 'balance:banking', 'audit:banking'], [['ledger', 'ledger'], ['accounts', 'acct']]),
      t('acct', 'Account', 'class', ['id:identity']),
      t('ledger', 'Ledger', 'class', ['post:books', 'balance:books', 'find:books', 'total:books'], [['txs', 'tx']]),
      t('tx', 'Transaction', 'class', ['reversed:books'], [['legs', 'entry']]),
      t('entry', 'Entry', 'class', ['amount:books']),
    ],
  },
  patterns: [
    { name: 'Double-entry ledger (event-sourced balances)', where: 'Ledger, Transaction, Entry', why: 'Balances are sums of immutable entries, so every number can be explained and audited; money cannot appear from nowhere.' },
    { name: 'Compensating transaction', where: 'Bank.reverse', why: 'History is never edited; a reversal is a new transaction with opposite entries.' },
  ],
  simulate,
  code: [
    { src: "const CASH = '__cash__';", what: 'An internal account for money entering or leaving the bank.', why: 'Deposits and withdrawals also need two sides to keep the ledger balanced.', how: 'The overdraft check skips this account.' },
    { src: "if (legs.reduce((s, e) => s + e.amount, 0) !== 0) throw new Error('Transaction legs must sum to zero');", what: 'Every transaction is balanced.', why: 'This one check makes creating or destroying money impossible.', how: 'Debits are negative, credits positive.' },
    { src: 'if (e.account !== CASH && after < 0) return', what: 'Refuse before writing if any customer account would go negative.', why: 'All legs are checked first, so a transfer is all-or-nothing.', how: 'Returns a refusal string instead of a Transaction.' },
    { src: "if (original.reversed) return `refused: ${txId} already reversed`;", what: 'A transaction reverses once.', why: 'Double reversal would move the money twice.', how: 'The flag is set only after the reversal posts.' },
    { src: "return this.ledger.total() === 0 ? 'ledger balanced' : 'LEDGER OUT OF BALANCE';", what: 'Audit: all entries ever written sum to zero.', why: 'A cheap invariant that catches any bug that creates money.', how: 'Sums every entry across every transaction.' },
  ],
  sample: [...ab, { op: 'balance', id: 'A' }, { op: 'balance', id: 'B' }, { op: 'audit' }],
  cases: [
    { name: 'deposit and transfer', kind: 'example', input: [...ab, { op: 'balance', id: 'A' }, { op: 'balance', id: 'B' }, { op: 'audit' }], expected: [...abOut, 'A balance 300', 'B balance 200', 'ledger balanced'], why: 'Balances are sums of entries.' },
    { name: 'overdraft refused, exact withdrawal allowed', kind: 'failure', input: [{ op: 'open', id: 'A' }, { op: 'deposit', id: 'A', amount: 100 }, { op: 'withdraw', id: 'A', amount: 150 }, { op: 'withdraw', id: 'A', amount: 100 }, { op: 'balance', id: 'A' }], expected: ['opened A', 'tx1: deposit 100 to A', 'refused: A has 100, needs 150', 'tx2: withdraw 100 from A', 'A balance 0'], why: 'Zero is allowed; below zero is not. Refusals do not use a transaction id.' },
    { name: 'reverse once', kind: 'edge', input: [...ab, { op: 'reverse', tx: 'tx2' }, { op: 'reverse', tx: 'tx2' }, { op: 'balance', id: 'A' }, { op: 'audit' }], expected: [...abOut, 'tx3: reversal of tx2', 'refused: tx2 already reversed', 'A balance 500', 'ledger balanced'], why: 'Reversal is a new transaction, allowed once.' },
    { name: 'reversal would overdraw', kind: 'failure', input: [...ab, { op: 'withdraw', id: 'B', amount: 150 }, { op: 'reverse', tx: 'tx2' }], expected: [...abOut, 'tx3: withdraw 150 from B', 'refused: B has 50, needs 200'], why: 'Reversals obey the same rules as any transaction.' },
  ],
  invalid: [
    { name: 'negative amount', input: [{ op: 'open', id: 'A' }, { op: 'deposit', id: 'A', amount: -5 }], error: 'Amount must be', why: 'A negative deposit is a disguised withdrawal.' },
    { name: 'unknown account', input: [{ op: 'balance', id: 'Q' }], error: 'Unknown account', why: 'Accounts must be opened first.' },
    { name: 'open twice', input: [{ op: 'open', id: 'A' }, { op: 'open', id: 'A' }], error: 'already exists', why: 'Account ids are unique.' },
  ],
  edgeCases: ['Withdraw the exact balance.', 'Transfer to self (allowed here: balance unchanged; consider refusing).', 'Reverse a deposit after the money was spent.', 'Reverse twice.'],
  extensions: ['Cached balances with periodic reconciliation against the ledger.', 'Interest as a scheduled transaction.', 'Concurrency: lock both accounts in a fixed order for transfers.'],
  alternatives: [
    { name: 'Mutable balance field per account', tradeoff: 'Fast and simple; no explanation of how a balance was reached, and bugs silently create money.' },
    { name: 'Balance field + transaction log', tradeoff: 'Fast reads; two sources of truth that can drift.' },
  ],
  tradeoffs: [
    { decision: 'Balance', chose: 'Derived from entries', gaveUp: 'O(1) balance reads.' },
    { decision: 'Refusal', chose: 'Returned, no transaction id used', gaveUp: 'A record of refused attempts (add an audit log if needed).' },
  ],
  hints: ['If a balance is wrong, how would you find out why?', 'What if every movement had two sides that cancel out?', 'Record immutable entries that sum to zero per transaction; derive balances; reverse by posting the opposite.'],
  rubric: [
    { dimension: 'Correctness', weak: 'Balances can go negative.', solid: 'Checks.', strong: 'All-or-nothing posting with checks before writing.' },
    { dimension: 'Auditability', weak: 'Mutable balances only.', solid: 'A log.', strong: 'Double entry with a zero-sum invariant.' },
    { dimension: 'History', weak: 'Edits or deletes transactions.', solid: 'Marks them.', strong: 'Compensating transactions.' },
    { dimension: 'Money type', weak: 'Floats.', solid: 'Integers.', strong: 'Integers with validation at the boundary.' },
  ],
  requirementChanges: [
    { change: 'Allow a 1 000 overdraft on premium accounts.', impact: 'The overdraft rule becomes per account.', response: 'Account carries a limit; Ledger.post asks a policy for the minimum balance per account.' },
    { change: 'Transfers between currencies.', impact: 'Legs no longer sum to zero in one unit.', response: 'Entries carry a currency; each currency must balance separately via FX accounts.' },
  ],
  assessment: [
    { competency: 'conceptual', prompt: 'Why does a deposit need an internal CASH account?', options: ['Speed', 'So the transaction still has two sides that sum to zero', 'To store the customer’s name'], answer: 1, why: 'Double entry needs a counter-party.' },
    { competency: 'predictive', prompt: 'A has 300. Transfer 300 A→B, then reverse it after B withdraws 100. Result?', options: ['tx reversed', 'refused: B has 200, needs 300', 'A balance 0'], answer: 1, why: 'The reversal would take B below zero.' },
    { competency: 'diagnostic', prompt: 'The audit says OUT OF BALANCE. Where do you look first?', answer: 'Any code path that writes entries without going through post(), since post() rejects unbalanced legs.', why: 'Invariants narrow the search.' },
  ],
};
