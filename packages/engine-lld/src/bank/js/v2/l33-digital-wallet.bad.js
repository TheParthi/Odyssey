// Planted bug: the monthly total counts every transfer ever made, so the limit never resets in a new month.
// Digital Wallet (lld-33), v2: requirement change "Monthly limit as well as daily."
// KycTier gains monthlyOut; the month's total is computed from the ledger like sentOn. A month is days 0–29, 30–59, ...

/** Limits that depend on how well the user is verified. */
class KycTier {
  constructor(name, maxBalance, dailyOut, monthlyOut) {
    this.name = name;
    this.maxBalance = maxBalance;
    this.dailyOut = dailyOut;
    this.monthlyOut = monthlyOut;
  }
  overMonthly(total) {
    return total > this.monthlyOut;
  }
  capExceeded(balance) {
    return this.maxBalance !== null && balance > this.maxBalance;
  }
  overDaily(total) {
    return total > this.dailyOut;
  }
}

const TIERS = {
  basic: new KycTier('basic', 10000, 5000, 12000),
  full: new KycTier('full', null, 50000, 200000)
};

class Account {
  constructor(id, tier) {
    this.id = id;
    this.tier = tier;
  }
  /** Would this balance break the tier's cap? */
  exceedsCap(balance) {
    return this.tier.capExceeded(balance);
  }
}

class Transaction {
  constructor(id, kind, legs, fingerprint, day) {
    this.reversed = false;
    this.id = id;
    this.kind = kind;
    this.legs = legs;
    this.fingerprint = fingerprint;
    this.day = day;
  }
  amountFor(account) {
    return this.legs.filter(([a]) => a === account).reduce((s, [, d]) => s + d, 0);
  }
}

/** Double-entry, append-only. Balances are derived from entries; nothing is edited in place. */
class Ledger {
  constructor() {
    this.txns = [];
    this.balances = new Map();
  }
  post(tx) {
    if (tx.legs.reduce((s, [, d]) => s + d, 0) !== 0) throw new Error(`Unbalanced transaction ${tx.id}`);
    for (const [a, d] of tx.legs) this.balances.set(a, this.balance(a) + d);
    this.txns.push(tx);
  }
  balance(account) {
    return this.balances.get(account) ?? 0;
  }
  find(id) {
    return this.txns.find((x) => x.id === id);
  }
  entries(account) {
    return this.txns.filter((x) => x.legs.some(([a]) => a === account)).map((x) => [x.id, x.amountFor(account)]);
  }
  sentInMonth(account, day) {
    const month = Math.floor(day / MONTH);
    return this.txns.filter((x) => x.kind === 'transfer' && month >= 0).reduce((s, x) => s + Math.max(0, -x.amountFor(account)), 0);
  }
  sentOn(account, day) {
    return this.txns.filter((x) => x.kind === 'transfer' && x.day === day).reduce((s, x) => s + Math.max(0, -x.amountFor(account)), 0);
  }
}

const BANK = '#bank';
const MONTH = 30;

const money = (d) => d >= 0 ? `+${d}` : `−${-d}`;

class WalletService {
  constructor() {
    this.accounts = new Map();
    this.ledger = new Ledger();
  }
  open(user, tier) {
    if (this.accounts.has(user)) throw new Error(`Duplicate wallet ${user}`);
    this.accounts.set(user, new Account(user, TIERS[tier]));
    return `${user}: wallet opened (${tier} KYC)`;
  }
  setKyc(user, tier) {
    this.account(user).tier = TIERS[tier];
    return `${user}: KYC ${tier}`;
  }
  topUp(id, user, amount) {
    const acc = this.account(user);
    positive(amount);
    const fp = `topup|${user}|${amount}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const after = this.ledger.balance(user) + amount;
    if (acc.exceedsCap(after)) return `refused: ${user}'s ${acc.tier.name} wallet would exceed ${acc.tier.maxBalance} (${after})`;
    this.ledger.post(new Transaction(id, 'topup', [[BANK, -amount], [user, amount]], fp, null));
    return `${id}: ${user} +${amount} from bank (balance ${after})`;
  }
  transfer(id, from, to, amount, day) {
    const src = this.account(from);
    const dst = this.account(to);
    positive(amount);
    if (from === to) throw new Error('Cannot transfer to the same wallet');
    const fp = `transfer|${from}|${to}|${amount}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const have = this.ledger.balance(from);
    if (have < amount) return `refused: ${from} has ${have}, needs ${amount}`;
    const today = this.ledger.sentOn(from, day) + amount;
    if (src.tier.overDaily(today)) return `refused: ${from}'s daily limit ${src.tier.dailyOut} would be exceeded (${today})`;
    const month = this.ledger.sentInMonth(from, day) + amount;
    if (src.tier.overMonthly(month)) return `refused: ${from}'s monthly limit ${src.tier.monthlyOut} would be exceeded (${month})`;
    if (dst.exceedsCap(this.ledger.balance(to) + amount)) return `refused: ${to}'s ${dst.tier.name} wallet would exceed ${dst.tier.maxBalance} (${this.ledger.balance(to) + amount})`;
    this.ledger.post(new Transaction(id, 'transfer', [[from, -amount], [to, amount]], fp, day));
    return `${id}: ${from} → ${to} ${amount} (${from} ${this.ledger.balance(from)}, ${to} ${this.ledger.balance(to)})`;
  }
  withdraw(id, user, amount) {
    this.account(user);
    positive(amount);
    const fp = `withdraw|${user}|${amount}`;
    const replay = this.replay(id, fp);
    if (replay !== null) return replay;
    const have = this.ledger.balance(user);
    if (have < amount) return `refused: ${user} has ${have}, needs ${amount}`;
    this.ledger.post(new Transaction(id, 'withdraw', [[user, -amount], [BANK, amount]], fp, null));
    return `${id}: ${user} −${amount} to bank (balance ${this.ledger.balance(user)})`;
  }
  reverse(id) {
    const tx = this.ledger.find(id);
    if (tx === undefined) throw new Error(`Unknown transaction ${id}`);
    if (tx.kind !== 'transfer') return 'refused: only transfers can be reversed';
    if (tx.reversed) return `refused: ${id} is already reversed`;
    const [[from, out], [to]] = [tx.legs[0] ?? ['', 0], tx.legs[1] ?? ['', 0]];
    const amount = -out;
    const have = this.ledger.balance(to);
    if (have < amount) return `refused: ${to} has only ${have} of ${amount} to reverse`;
    // A reversal is a new, opposite transaction; the original stays in the history.
    this.ledger.post(new Transaction(`${id}-rev`, 'reversal', [[to, -amount], [from, amount]], `reversal|${id}`, null));
    tx.reversed = true;
    return `${id} reversed: ${to} → ${from} ${amount} (${from} ${this.ledger.balance(from)}, ${to} ${this.ledger.balance(to)})`;
  }
  statement(user) {
    this.account(user);
    const lines = this.ledger.entries(user).map(([id, d]) => `${money(d)} ${id}`);
    return `${user}: ${lines.length === 0 ? 'no activity' : lines.join(', ')}; balance ${this.ledger.balance(user)}`;
  }
  /** Same id and same request: report it was applied. Same id, different request: refuse. */
  replay(id, fingerprint) {
    const earlier = this.ledger.find(id);
    if (earlier === undefined) return null;
    return earlier.fingerprint === fingerprint ? `${id}: already applied` : `refused: ${id} was used for a different request`;
  }
  account(user) {
    const a = this.accounts.get(user);
    if (a === undefined) throw new Error(`Unknown wallet ${user}`);
    return a;
  }
}

function positive(amount) {
  if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
}

function simulate(ops) {
  const svc = new WalletService();
  return ops.map((o) => {
    switch (o.op) {
      case 'open': return svc.open(o.user, o.kyc);
      case 'kyc': return svc.setKyc(o.user, o.level);
      case 'topup': return svc.topUp(o.id, o.user, o.amount);
      case 'transfer': return svc.transfer(o.id, o.from, o.to, o.amount, o.day);
      case 'withdraw': return svc.withdraw(o.id, o.user, o.amount);
      case 'reverse': return svc.reverse(o.id);
      case 'statement': return svc.statement(o.user);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
