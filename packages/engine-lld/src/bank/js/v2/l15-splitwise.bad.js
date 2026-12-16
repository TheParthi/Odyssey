// Planted bug: the shares split divides by the number of people instead of the total weight, so 2:1:1 shares come out wrong.
// Splitwise (lld-15), v2: requirement change "Split by shares (e.g. 2:1:1)."
// A SharesSplit strategy reuses spread() with the given weights; nothing else changes.
// Amounts are whole cents; split rules are strategies; debts are kept pairwise.

// Integer cents: the leftover cents go one each to the first participants.
function spread(amount, weights, total) {
  const base = weights.map((w) => Math.floor((amount * w) / total));
  let left = amount - base.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i++, left--) base[i % base.length] = (base[i % base.length] ?? 0) + 1;
  return base;
}

class EqualSplit {
  shares(amount, count) {
    return spread(amount, Array.from({ length: count }, () => 1), count);
  }
}

class ExactSplit {
  shares(amount, count, input) {
    if (input.length !== count) throw new Error('Give one exact share per participant');
    if (input.reduce((a, b) => a + b, 0) !== amount) throw new Error(`Exact shares must add up to ${amount}`);
    return [...input];
  }
}

class PercentSplit {
  shares(amount, count, input) {
    if (input.length !== count) throw new Error('Give one percentage per participant');
    if (input.reduce((a, b) => a + b, 0) !== 100) throw new Error('Percentages must add up to 100');
    return spread(amount, input, 100);
  }
}

class SharesSplit {
  shares(amount, count, input) {
    if (input.length !== count) throw new Error('Give one share weight per participant');
    if (input.some((w) => !Number.isInteger(w) || w < 1)) throw new Error('Share weights must be whole numbers of at least 1');
    return spread(amount, input, count);
  }
}

// Pairwise debts: key "a|b" with a < b; a positive value means a owes b.
class BalanceSheet {
  constructor() {
    this.pair = new Map();
  }
  add(debtor, creditor, amount) {
    if (debtor === creditor || amount === 0) return;
    const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
    const signed = debtor === a ? amount : -amount;
    this.pair.set(`${a}|${b}`, (this.pair.get(`${a}|${b}`) ?? 0) + signed);
  }
  owed(debtor, creditor) {
    const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
    const v = this.pair.get(`${a}|${b}`) ?? 0;
    return Math.max(0, debtor === a ? v : -v);
  }
  lines() {
    const out = [];
    for (const [key, v] of [...this.pair].sort(([x], [y]) => x.localeCompare(y))) {
      const [a = '', b = ''] = key.split('|');
      if (v > 0) out.push(`${a} owes ${b} ${v}`);
      if (v < 0) out.push(`${b} owes ${a} ${-v}`);
    }
    return out;
  }
  nets() {
    const net = new Map();
    for (const [key, v] of this.pair) {
      const [a = '', b = ''] = key.split('|');
      net.set(a, (net.get(a) ?? 0) - v);
      net.set(b, (net.get(b) ?? 0) + v);
    }
    return net;
  }
}

// Fewer transfers: the biggest debtor repeatedly pays the biggest creditor.
class DebtSimplifier {
  plan(nets) {
    const people = [...nets].filter(([, v]) => v !== 0).map(([id, v]) => ({ id, v }));
    const out = [];
    for (;;) {
      people.sort((x, y) => x.v - y.v || x.id.localeCompare(y.id));
      const debtor = people[0];
      const creditor = people[people.length - 1];
      if (debtor === undefined || creditor === undefined || debtor.v >= 0) break;
      const amount = Math.min(-debtor.v, creditor.v);
      out.push(`${debtor.id} pays ${creditor.id} ${amount}`);
      debtor.v += amount;
      creditor.v -= amount;
    }
    return out;
  }
}

class ExpenseManager {
  constructor() {
    this.users = new Set();
    this.sheet = new BalanceSheet();
    this.strategies = { equal: new EqualSplit(), exact: new ExactSplit(), percent: new PercentSplit(), shares: new SharesSplit() };
  }

  addUser(id) {
    this.users.add(id);
  }
  expense(paidBy, amount, split, among, input) {
    for (const u of [paidBy, ...among]) this.known(u);
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number');
    if (among.length === 0) throw new Error('An expense needs at least one participant');
    const shares = this.strategies[split].shares(amount, among.length, input);
    among.forEach((u, i) => this.sheet.add(u, paidBy, shares[i] ?? 0));
    return `${paidBy} paid ${amount}: ${among.map((u, i) => `${u} ${shares[i] ?? 0}`).join(', ')}`;
  }
  settle(from, to, amount) {
    this.known(from);
    this.known(to);
    const owed = this.sheet.owed(from, to);
    if (amount > owed) return `refused: ${from} owes ${to} ${owed}`;
    this.sheet.add(to, from, amount);
    return `${from} paid ${to} ${amount}`;
  }
  balances() {
    const lines = this.sheet.lines();
    return lines.length === 0 ? 'all settled' : lines.join('; ');
  }
  simplify() {
    const plan = new DebtSimplifier().plan(this.sheet.nets());
    return plan.length === 0 ? 'nothing to pay' : plan.join('; ');
  }
  known(u) {
    if (!this.users.has(u)) throw new Error(`Unknown user ${u}`);
  }
}

function simulate(script) {
  const m = new ExpenseManager();
  return script.map((o) => {
    switch (o.op) {
      case 'user':
        m.addUser(o.id);
        return `user ${o.id}`;
      case 'expense':
        return m.expense(o.paidBy, o.amount, o.split, o.among, o.shares ?? []);
      case 'settle':
        return m.settle(o.from, o.to, o.amount);
      case 'balances':
        return m.balances();
      case 'simplify':
        return m.simplify();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
