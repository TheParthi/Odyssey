import { lldCredit, t, type LldProblem } from '../types.js';

export type Tier = 'basic' | 'full';

export type WalletOp =
  | { readonly op: 'open'; readonly user: string; readonly kyc: Tier }
  | { readonly op: 'kyc'; readonly user: string; readonly level: Tier }
  | { readonly op: 'topup'; readonly id: string; readonly user: string; readonly amount: number }
  | { readonly op: 'transfer'; readonly id: string; readonly from: string; readonly to: string; readonly amount: number; readonly day: number }
  | { readonly op: 'withdraw'; readonly id: string; readonly user: string; readonly amount: number }
  | { readonly op: 'reverse'; readonly id: string }
  | { readonly op: 'statement'; readonly user: string };

/** Limits that depend on how well the user is verified. */
class KycTier {
  constructor(readonly name: Tier, readonly maxBalance: number | null, readonly dailyOut: number) {}
  capExceeded(balance: number): boolean {
    return this.maxBalance !== null && balance > this.maxBalance;
  }
  overDaily(total: number): boolean {
    return total > this.dailyOut;
  }
}

const TIERS: Readonly<Record<Tier, KycTier>> = {
  basic: new KycTier('basic', 10000, 5000),
  full: new KycTier('full', null, 50000),
};

class Account {
  constructor(readonly id: string, public tier: KycTier) {}
  /** Would this balance break the tier's cap? */
  exceedsCap(balance: number): boolean {
    return this.tier.capExceeded(balance);
  }
}

type Kind = 'topup' | 'transfer' | 'withdraw' | 'reversal';

class Transaction {
  reversed = false;
  constructor(readonly id: string, readonly kind: Kind, readonly legs: ReadonlyArray<readonly [string, number]>, readonly fingerprint: string, readonly day: number | null) {}
  amountFor(account: string): number {
    return this.legs.filter(([a]) => a === account).reduce((s, [, d]) => s + d, 0);
  }
}

/** Double-entry, append-only. Balances are derived from entries; nothing is edited in place. */
class Ledger {
  private readonly txns: Transaction[] = [];
  private readonly balances = new Map<string, number>();
  post(tx: Transaction): void {
    if (tx.legs.reduce((s, [, d]) => s + d, 0) !== 0) throw new Error(`Unbalanced transaction ${tx.id}`);
    for (const [a, d] of tx.legs) this.balances.set(a, this.balance(a) + d);
    this.txns.push(tx);
  }
  balance(account: string): number {
    return this.balances.get(account) ?? 0;
  }
  find(id: string): Transaction | undefined {
    return this.txns.find((x) => x.id === id);
  }
  entries(account: string): ReadonlyArray<readonly [string, number]> {
    return this.txns.filter((x) => x.legs.some(([a]) => a === account)).map((x) => [x.id, x.amountFor(account)] as const);
  }
  sentOn(account: string, day: number): number {
    return this.txns.filter((x) => x.kind === 'transfer' && x.day === day).reduce((s, x) => s + Math.max(0, -x.amountFor(account)), 0);
  }
}

const BANK = '#bank';
const money = (d: number): string => (d >= 0 ? `+${String(d)}` : `−${String(-d)}`);

class WalletService {
  private readonly accounts = new Map<string, Account>();
  private readonly ledger = new Ledger();

  open(user: string, tier: Tier): string {
    if (this.accounts.has(user)) throw new Error(`Duplicate wallet ${user}`);
    this.accounts.set(user, new Account(user, TIERS[tier]));
    return `${user}: wallet opened (${tier} KYC)`;
  }

  setKyc(user: string, tier: Tier): string {
    this.account(user).tier = TIERS[tier];
    return `${user}: KYC ${tier}`;
  }

  topUp(id: string, user: string, amount: number): string {
    const acc = this.account(user);
    positive(amount);
    const fp = `topup|${user}|${String(amount)}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const after = this.ledger.balance(user) + amount;
    if (acc.exceedsCap(after)) return `refused: ${user}'s ${acc.tier.name} wallet would exceed ${String(acc.tier.maxBalance)} (${String(after)})`;
    this.ledger.post(new Transaction(id, 'topup', [[BANK, -amount], [user, amount]], fp, null));
    return `${id}: ${user} +${String(amount)} from bank (balance ${String(after)})`;
  }

  transfer(id: string, from: string, to: string, amount: number, day: number): string {
    const src = this.account(from);
    const dst = this.account(to);
    positive(amount);
    if (from === to) throw new Error('Cannot transfer to the same wallet');
    const fp = `transfer|${from}|${to}|${String(amount)}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const have = this.ledger.balance(from);
    if (have < amount) return `refused: ${from} has ${String(have)}, needs ${String(amount)}`;
    const today = this.ledger.sentOn(from, day) + amount;
    if (src.tier.overDaily(today)) return `refused: ${from}'s daily limit ${String(src.tier.dailyOut)} would be exceeded (${String(today)})`;
    if (dst.exceedsCap(this.ledger.balance(to) + amount)) return `refused: ${to}'s ${dst.tier.name} wallet would exceed ${String(dst.tier.maxBalance)} (${String(this.ledger.balance(to) + amount)})`;
    this.ledger.post(new Transaction(id, 'transfer', [[from, -amount], [to, amount]], fp, day));
    return `${id}: ${from} → ${to} ${String(amount)} (${from} ${String(this.ledger.balance(from))}, ${to} ${String(this.ledger.balance(to))})`;
  }

  withdraw(id: string, user: string, amount: number): string {
    this.account(user);
    positive(amount);
    const fp = `withdraw|${user}|${String(amount)}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const have = this.ledger.balance(user);
    if (have < amount) return `refused: ${user} has ${String(have)}, needs ${String(amount)}`;
    this.ledger.post(new Transaction(id, 'withdraw', [[user, -amount], [BANK, amount]], fp, null));
    return `${id}: ${user} −${String(amount)} to bank (balance ${String(this.ledger.balance(user))})`;
  }

  reverse(id: string): string {
    const tx = this.ledger.find(id);
    if (tx === undefined) throw new Error(`Unknown transaction ${id}`);
    if (tx.kind !== 'transfer') return 'refused: only transfers can be reversed';
    if (tx.reversed) return `refused: ${id} is already reversed`;
    const [[from, out], [to]] = [tx.legs[0] ?? ['', 0], tx.legs[1] ?? ['', 0]];
    const amount = -out;
    const have = this.ledger.balance(to);
    if (have < amount) return `refused: ${to} has only ${String(have)} of ${String(amount)} to reverse`;
    // A reversal is a new, opposite transaction; the original stays in the history.
    this.ledger.post(new Transaction(`${id}-rev`, 'reversal', [[to, -amount], [from, amount]], `reversal|${id}`, null));
    tx.reversed = true;
    return `${id} reversed: ${to} → ${from} ${String(amount)} (${from} ${String(this.ledger.balance(from))}, ${to} ${String(this.ledger.balance(to))})`;
  }

  statement(user: string): string {
    this.account(user);
    const lines = this.ledger.entries(user).map(([id, d]) => `${money(d)} ${id}`);
    return `${user}: ${lines.length === 0 ? 'no activity' : lines.join(', ')}; balance ${String(this.ledger.balance(user))}`;
  }

  /** Same id and same request: report it was applied. Same id, different request: refuse. */
  private replay(id: string, fingerprint: string): string | null {
    const earlier = this.ledger.find(id);
    if (earlier === undefined) return null;
    return earlier.fingerprint === fingerprint ? `${id}: already applied` : `refused: ${id} was used for a different request`;
  }
  private account(user: string): Account {
    const a = this.accounts.get(user);
    if (a === undefined) throw new Error(`Unknown wallet ${user}`);
    return a;
  }
}

function positive(amount: number): void {
  if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
}

function simulate(ops: ReadonlyArray<WalletOp>): string[] {
  const svc = new WalletService();
  return ops.map((o) => {
    switch (o.op) {
      case 'open':
        return svc.open(o.user, o.kyc);
      case 'kyc':
        return svc.setKyc(o.user, o.level);
      case 'topup':
        return svc.topUp(o.id, o.user, o.amount);
      case 'transfer':
        return svc.transfer(o.id, o.from, o.to, o.amount, o.day);
      case 'withdraw':
        return svc.withdraw(o.id, o.user, o.amount);
      case 'reverse':
        return svc.reverse(o.id);
      case 'statement':
        return svc.statement(o.user);
    }
  });
}

const source = { number: 33, title: 'Digital Wallet', level: 'Advanced', origin: 'owner-brief' } as const;
const open = (user: string, kyc: Tier): WalletOp => ({ op: 'open', user, kyc });
const topup = (id: string, user: string, amount: number): WalletOp => ({ op: 'topup', id, user, amount });
const transfer = (id: string, from: string, to: string, amount: number, day: number): WalletOp => ({ op: 'transfer', id, from, to, amount, day });
const reverse = (id: string): WalletOp => ({ op: 'reverse', id });

export const l33: LldProblem<ReadonlyArray<WalletOp>, string[]> = {
  id: 'lld-33',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — digital wallet service', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/digital-wallet-service.md' },
    { label: 'techinterview.org — LLD digital wallet', url: 'https://techinterview.org/lld-digital-wallet/' },
    { label: 'cses-analyses LLD notes — digital wallet service', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/digital-wallet-service' },
  ]),
  statement:
    'Design a digital wallet: users top up from a bank, transfer to each other and withdraw. Every movement is a balanced double-entry transaction in an append-only ledger, and balances come from the ledger. KYC tiers set a balance cap and a daily transfer limit; client-supplied transaction ids make retries safe; a transfer can be reversed by a compensating transaction if the recipient still has the money.',
  functional: [
    'Open wallets with a KYC tier; upgrade the tier.',
    'Top up, transfer and withdraw with balance checks.',
    'Enforce balance caps and daily outgoing limits by tier.',
    'Treat a repeated transaction id as already applied (or refuse a different request under it).',
    'Reverse a transfer with a compensating transaction; show statements.',
  ],
  nonFunctional: ['Every transaction balances to zero.', 'History is never edited.', 'Limits change by tier without code changes in the flows.'],
  clarifying: [
    { question: 'Do reversals count against daily limits or caps?', assumption: 'No; they undo an earlier movement.' },
    { question: 'Do withdrawals count towards the daily transfer limit?', assumption: 'No, only transfers to other users.' },
    { question: 'Where does top-up money come from?', assumption: 'An external bank account represented in the ledger.' },
    { question: 'Partial reversal?', assumption: 'No; all or nothing.' },
  ],
  entities: [
    { name: 'WalletService', responsibility: 'Facade: checks, limits, idempotency, reversal, statements.' },
    { name: 'Account', responsibility: 'A user’s wallet and its KYC tier.' },
    { name: 'KycTier', responsibility: 'Balance cap and daily outgoing limit.' },
    { name: 'Ledger', responsibility: 'Append-only balanced transactions and derived balances.' },
    { name: 'Transaction', responsibility: 'Id, kind, legs, fingerprint, day, reversed flag.' },
  ],
  relationships: [
    { from: 'WalletService', to: 'Account', kind: 'composition', multiplicity: '1 → 0..*', why: 'All wallets.' },
    { from: 'WalletService', to: 'Ledger', kind: 'composition', multiplicity: '1 → 1', why: 'Single source of truth for money.' },
    { from: 'Ledger', to: 'Transaction', kind: 'composition', multiplicity: '1 → 0..*', why: 'Append-only history.' },
    { from: 'Account', to: 'KycTier', kind: 'association', multiplicity: '0..* → 1', why: 'Limits for this user.' },
    { from: 'Transaction', to: 'Account', kind: 'dependency', multiplicity: '', why: 'Legs name accounts by id.' },
  ],
  model: {
    types: [
      t('svc', 'WalletService', 'class', ['open:wallet', 'topUp:wallet', 'transfer:wallet', 'withdraw:wallet', 'reverse:wallet', 'statement:wallet', '-replay:wallet'], [['accounts', 'acc'], ['ledger', 'led']]),
      t('acc', 'Account', 'class', ['exceedsCap:limits'], [['tier', 'tier']]),
      t('tier', 'KycTier', 'class', ['capExceeded:limits', 'overDaily:limits']),
      t('led', 'Ledger', 'class', ['post:ledger', 'balance:ledger', 'find:ledger', 'entries:ledger', 'sentOn:ledger'], [['txns', 'tx']]),
      t('tx', 'Transaction', 'class', ['amountFor:ledger']),
    ],
  },
  patterns: [
    { name: 'Double-entry ledger', where: 'Ledger.post / Transaction.legs', why: 'Money is never created or lost: every movement has equal and opposite legs, which makes audits and reconciliation possible.' },
    { name: 'Compensating transaction', where: 'reverse()', why: 'History stays immutable; an undo is a new opposite entry.' },
    { name: 'Strategy (policy objects)', where: 'KycTier', why: 'Limits differ by verification level and change by regulation.' },
    { name: 'Idempotency key', where: 'replay()', why: 'Clients retry over flaky networks; a repeat must not move money twice.' },
  ],
  simulate,
  code: [
    { src: "if (tx.legs.reduce((s, [, d]) => s + d, 0) !== 0) throw new Error(`Unbalanced transaction ${tx.id}`);", what: 'Every transaction sums to zero.', why: 'The core double-entry invariant.', how: 'An internal error if violated.' },
    { src: "return this.txns.filter((x) => x.kind === 'transfer' && x.day === day).reduce((s, x) => s + Math.max(0, -x.amountFor(account)), 0);", what: 'Today’s outgoing transfers.', why: 'Daily limits are computed from history, not a separate counter.', how: 'Only negative legs of this account count.' },
    { src: "if (src.tier.overDaily(today)) return `refused: ${from}'s daily limit ${String(src.tier.dailyOut)} would be exceeded (${String(today)})`;", what: 'Tier limit check.', why: 'Regulation and fraud control.', how: 'Includes this transfer.' },
    { src: '// A reversal is a new, opposite transaction; the original stays in the history.', what: 'Compensation.', why: 'Auditors need both the mistake and the fix.', how: 'Marks the original reversed to stop double reversals.' },
    { src: '/** Same id and same request: report it was applied. Same id, different request: refuse. */', what: 'Idempotency with a fingerprint.', why: 'Catches client bugs that reuse ids.', how: 'Fingerprint = kind, accounts, amount.' },
  ],
  sample: [open('ana', 'full'), topup('t1', 'ana', 500), { op: 'statement', user: 'ana' }],
  cases: [
    {
      name: 'top-up, transfer, replay, withdraw, statements',
      kind: 'example',
      input: [open('ana', 'full'), open('bo', 'basic'), topup('t1', 'ana', 6000), transfer('x1', 'ana', 'bo', 2000, 1), transfer('x1', 'ana', 'bo', 2000, 1), transfer('x1', 'ana', 'bo', 2500, 1), { op: 'withdraw', id: 'w1', user: 'bo', amount: 500 }, { op: 'statement', user: 'bo' }, { op: 'statement', user: 'ana' }],
      expected: [
        'ana: wallet opened (full KYC)',
        'bo: wallet opened (basic KYC)',
        't1: ana +6000 from bank (balance 6000)',
        'x1: ana → bo 2000 (ana 4000, bo 2000)',
        'x1: already applied',
        'refused: x1 was used for a different request',
        'w1: bo −500 to bank (balance 1500)',
        'bo: +2000 x1, −500 w1; balance 1500',
        'ana: +6000 t1, −2000 x1; balance 4000',
      ],
      why: 'The retry moves nothing; the statement lists ledger legs for each user.',
    },
    {
      name: 'daily limit by day, balance cap, KYC upgrade',
      kind: 'edge',
      input: [open('ana', 'basic'), open('bo', 'basic'), topup('t1', 'ana', 9000), transfer('x1', 'ana', 'bo', 3000, 1), transfer('x2', 'ana', 'bo', 2500, 1), transfer('x2', 'ana', 'bo', 2500, 2), topup('t2', 'bo', 4600), { op: 'kyc', user: 'bo', level: 'full' }, topup('t2', 'bo', 4600)],
      expected: [
        'ana: wallet opened (basic KYC)',
        'bo: wallet opened (basic KYC)',
        't1: ana +9000 from bank (balance 9000)',
        'x1: ana → bo 3000 (ana 6000, bo 3000)',
        "refused: ana's daily limit 5000 would be exceeded (5500)",
        'x2: ana → bo 2500 (ana 3500, bo 5500)',
        "refused: bo's basic wallet would exceed 10000 (10100)",
        'bo: KYC full',
        't2: bo +4600 from bank (balance 10100)',
      ],
      why: 'A refused id is not recorded, so x2 and t2 can be retried; a new day resets the limit; full KYC removes the cap.',
    },
    {
      name: 'insufficient funds, reversal needs the money back',
      kind: 'failure',
      input: [open('ana', 'full'), open('bo', 'full'), topup('t1', 'ana', 1000), transfer('x1', 'ana', 'bo', 800, 1), transfer('x2', 'ana', 'bo', 300, 1), { op: 'withdraw', id: 'w1', user: 'bo', amount: 700 }, reverse('x1'), reverse('t1'), topup('t2', 'bo', 700), reverse('x1'), reverse('x1')],
      expected: [
        'ana: wallet opened (full KYC)',
        'bo: wallet opened (full KYC)',
        't1: ana +1000 from bank (balance 1000)',
        'x1: ana → bo 800 (ana 200, bo 800)',
        'refused: ana has 200, needs 300',
        'w1: bo −700 to bank (balance 100)',
        'refused: bo has only 100 of 800 to reverse',
        'refused: only transfers can be reversed',
        't2: bo +700 from bank (balance 800)',
        'x1 reversed: bo → ana 800 (ana 1000, bo 0)',
        'refused: x1 is already reversed',
      ],
      why: 'Balances never go negative; a reversal is allowed once the recipient holds the amount again.',
    },
  ],
  invalid: [
    { name: 'transfer to self', input: [open('ana', 'full'), transfer('x1', 'ana', 'ana', 10, 1)], error: 'same wallet', why: 'Meaningless movement.' },
    { name: 'unknown wallet', input: [topup('t1', 'zed', 10)], error: 'Unknown wallet', why: 'Not opened.' },
    { name: 'negative amount', input: [open('ana', 'full'), topup('t1', 'ana', -5)], error: 'positive whole number', why: 'Use withdraw instead.' },
  ],
  edgeCases: ['A transfer exactly equal to the balance.', 'A transfer that hits the limit exactly (5000 allowed).', 'Reversing after the sender upgraded or downgraded KYC.', 'Statement for a wallet with no activity.'],
  extensions: ['Holds (pending transactions) for card authorisations.', 'Multi-currency wallets with FX legs.', 'Concurrency: per-account locks or optimistic versions around post().', 'Fees as a third leg to a revenue account.'],
  alternatives: [
    { name: 'A mutable balance column only', tradeoff: 'Simple and fast; no audit trail and errors are unrecoverable.' },
    { name: 'Event sourcing per account', tradeoff: 'Similar history; cross-account atomicity becomes harder.' },
  ],
  tradeoffs: [
    { decision: 'Balances', chose: 'Cached from ledger postings', gaveUp: 'Recomputing from history on every read (slower but self-checking).' },
    { decision: 'Reversal', chose: 'Only if the recipient can pay it back', gaveUp: 'Allowing negative balances and debt collection.' },
  ],
  hints: [
    'Where does top-up money come from in your model? Where does it go on withdrawal?',
    'How would you undo a transfer without editing history?',
    'Transactions with balanced legs in an append-only ledger; accounts with tier policies; idempotency by id + fingerprint; reversal as a new transaction.',
  ],
  rubric: [
    { dimension: 'Money integrity', weak: 'Balance fields edited directly.', solid: 'Transaction log.', strong: 'Balanced double-entry with an external account.' },
    { dimension: 'Safety', weak: 'Retries double-pay.', solid: 'Id check.', strong: 'Id + fingerprint, refusals not recorded.' },
    { dimension: 'Limits', weak: 'None.', solid: 'Hard-coded.', strong: 'Tier objects: caps and daily limits from history.' },
    { dimension: 'Corrections', weak: 'Delete rows.', solid: 'Refund.', strong: 'Compensating transactions with guards.' },
  ],
  requirementChanges: [
    { change: 'Charge 1% fee on withdrawals.', impact: 'Extra movement.', response: 'Withdrawal gets a third leg to a #fees account; legs still sum to zero.' },
    { change: 'Monthly limit as well as daily.', impact: 'New limit.', response: 'KycTier gains monthlyOut; computed from the ledger like sentOn.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Basic tier. Transfers today: 2000 and 2500. A third of 600?', options: ['Refused (5100 > 5000)', 'Allowed', 'Allowed only if the balance is 10000'], answer: 0, why: 'Daily outgoing would be 5100.' },
    { competency: 'conceptual', prompt: 'Why does a top-up need a bank account in the ledger at all?', answer: 'So that every transaction balances: money entering the wallet comes from somewhere, and the bank account’s balance shows the total held for users.', why: 'Double-entry needs both sides.' },
  ],
};
