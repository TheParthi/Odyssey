import { lldCredit, t, type LldProblem } from '../types.js';

export type SplitOp =
  | { readonly op: 'user'; readonly id: string }
  | { readonly op: 'expense'; readonly paidBy: string; readonly amount: number; readonly split: 'equal' | 'exact' | 'percent'; readonly among: ReadonlyArray<string>; readonly shares?: ReadonlyArray<number> }
  | { readonly op: 'settle'; readonly from: string; readonly to: string; readonly amount: number }
  | { readonly op: 'balances' }
  | { readonly op: 'simplify' };

interface SplitStrategy {
  /** Returns each participant's share, in the order given; shares always add up to the amount. */
  shares(amount: number, count: number, input: ReadonlyArray<number>): number[];
}

/** Integer cents: the leftover cents go one each to the first participants. */
function spread(amount: number, weights: ReadonlyArray<number>, total: number): number[] {
  const base = weights.map((w) => Math.floor((amount * w) / total));
  let left = amount - base.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i++, left--) base[i % base.length] = (base[i % base.length] ?? 0) + 1;
  return base;
}

class EqualSplit implements SplitStrategy {
  shares(amount: number, count: number): number[] {
    return spread(amount, Array.from({ length: count }, () => 1), count);
  }
}

class ExactSplit implements SplitStrategy {
  shares(amount: number, count: number, input: ReadonlyArray<number>): number[] {
    if (input.length !== count) throw new Error('Give one exact share per participant');
    if (input.reduce((a, b) => a + b, 0) !== amount) throw new Error(`Exact shares must add up to ${String(amount)}`);
    return [...input];
  }
}

class PercentSplit implements SplitStrategy {
  shares(amount: number, count: number, input: ReadonlyArray<number>): number[] {
    if (input.length !== count) throw new Error('Give one percentage per participant');
    if (input.reduce((a, b) => a + b, 0) !== 100) throw new Error('Percentages must add up to 100');
    return spread(amount, input, 100);
  }
}

/** Pairwise debts. key "a|b" with a < b; a positive value means a owes b. */
class BalanceSheet {
  private readonly pair = new Map<string, number>();
  add(debtor: string, creditor: string, amount: number): void {
    if (debtor === creditor || amount === 0) return;
    const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
    const signed = debtor === a ? amount : -amount;
    this.pair.set(`${a}|${b}`, (this.pair.get(`${a}|${b}`) ?? 0) + signed);
  }
  owed(debtor: string, creditor: string): number {
    const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
    const v = this.pair.get(`${a}|${b}`) ?? 0;
    return Math.max(0, debtor === a ? v : -v);
  }
  lines(): string[] {
    const out: string[] = [];
    for (const [key, v] of [...this.pair].sort(([x], [y]) => x.localeCompare(y))) {
      const [a = '', b = ''] = key.split('|');
      if (v > 0) out.push(`${a} owes ${b} ${String(v)}`);
      if (v < 0) out.push(`${b} owes ${a} ${String(-v)}`);
    }
    return out;
  }
  /** Net position per person: positive = is owed money overall. */
  nets(): Map<string, number> {
    const net = new Map<string, number>();
    for (const [key, v] of this.pair) {
      const [a = '', b = ''] = key.split('|');
      net.set(a, (net.get(a) ?? 0) - v);
      net.set(b, (net.get(b) ?? 0) + v);
    }
    return net;
  }
}

/** Fewer transfers: the biggest debtor repeatedly pays the biggest creditor. */
class DebtSimplifier {
  plan(nets: ReadonlyMap<string, number>): string[] {
    const people = [...nets].filter(([, v]) => v !== 0).map(([id, v]) => ({ id, v }));
    const out: string[] = [];
    for (;;) {
      people.sort((x, y) => x.v - y.v || x.id.localeCompare(y.id));
      const debtor = people[0];
      const creditor = people[people.length - 1];
      if (debtor === undefined || creditor === undefined || debtor.v >= 0) break;
      const amount = Math.min(-debtor.v, creditor.v);
      out.push(`${debtor.id} pays ${creditor.id} ${String(amount)}`);
      debtor.v += amount;
      creditor.v -= amount;
    }
    return out;
  }
}

class ExpenseManager {
  private readonly users = new Set<string>();
  private readonly sheet = new BalanceSheet();
  private readonly strategies: Readonly<Record<'equal' | 'exact' | 'percent', SplitStrategy>> = { equal: new EqualSplit(), exact: new ExactSplit(), percent: new PercentSplit() };

  addUser(id: string): void {
    this.users.add(id);
  }
  expense(paidBy: string, amount: number, split: 'equal' | 'exact' | 'percent', among: ReadonlyArray<string>, input: ReadonlyArray<number>): string {
    for (const u of [paidBy, ...among]) this.known(u);
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number');
    if (among.length === 0) throw new Error('An expense needs at least one participant');
    const shares = this.strategies[split].shares(amount, among.length, input);
    among.forEach((u, i) => this.sheet.add(u, paidBy, shares[i] ?? 0));
    return `${paidBy} paid ${String(amount)}: ${among.map((u, i) => `${u} ${String(shares[i] ?? 0)}`).join(', ')}`;
  }
  settle(from: string, to: string, amount: number): string {
    this.known(from);
    this.known(to);
    const owed = this.sheet.owed(from, to);
    if (amount > owed) return `refused: ${from} owes ${to} ${String(owed)}`;
    this.sheet.add(to, from, amount);
    return `${from} paid ${to} ${String(amount)}`;
  }
  balances(): string {
    const lines = this.sheet.lines();
    return lines.length === 0 ? 'all settled' : lines.join('; ');
  }
  simplify(): string {
    const plan = new DebtSimplifier().plan(this.sheet.nets());
    return plan.length === 0 ? 'nothing to pay' : plan.join('; ');
  }
  private known(u: string): void {
    if (!this.users.has(u)) throw new Error(`Unknown user ${u}`);
  }
}

function simulate(ops: ReadonlyArray<SplitOp>): string[] {
  const m = new ExpenseManager();
  return ops.map((o) => {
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
    }
  });
}

const source = { number: 15, title: 'Splitwise', level: 'Intermediate', origin: 'owner-brief' } as const;
const trio: ReadonlyArray<SplitOp> = [{ op: 'user', id: 'ana' }, { op: 'user', id: 'bo' }, { op: 'user', id: 'cy' }];
const trioOut = ['user ana', 'user bo', 'user cy'];
const dinner: SplitOp = { op: 'expense', paidBy: 'ana', amount: 900, split: 'equal', among: ['ana', 'bo', 'cy'] };
const taxi: SplitOp = { op: 'expense', paidBy: 'bo', amount: 300, split: 'exact', among: ['ana', 'cy'], shares: [100, 200] };
const twoOut = ['ana paid 900: ana 300, bo 300, cy 300', 'bo paid 300: ana 100, cy 200'];

export const l15: LldProblem<ReadonlyArray<SplitOp>, string[]> = {
  id: 'lld-15',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Splitwise', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/splitwise.md' },
    { label: 'GeeksforGeeks — Splitwise design', url: 'https://www.geeksforgeeks.org/?p=1002298' },
  ]),
  statement:
    'Design an expense-sharing app: friends record who paid for what and how it is split — equally, by exact amounts, or by percentages. The app keeps who owes whom, records repayments, and suggests a short list of payments that settles everyone.',
  functional: ['Record an expense with equal, exact or percent split.', 'Show pairwise balances (netted in both directions).', 'Record a settlement no larger than what is owed.', 'Suggest simplified payments that settle all debts.'],
  nonFunctional: ['Integer cents; shares always add up to the expense exactly.', 'New split types without changing the manager.'],
  clarifying: [
    { question: 'Rounding?', assumption: 'Floor each share; leftover cents go one each to the first participants.' },
    { question: 'Must the payer be a participant?', assumption: 'No; a payer may pay for others only.' },
    { question: 'Simplification across groups?', assumption: 'One global group here.' },
  ],
  entities: [
    { name: 'ExpenseManager', responsibility: 'Validates and records expenses and settlements.' },
    { name: 'SplitStrategy', responsibility: 'Turns an amount into shares.' },
    { name: 'EqualSplit', responsibility: 'Equal shares with cent remainders.' },
    { name: 'ExactSplit', responsibility: 'Given shares, checked to add up.' },
    { name: 'PercentSplit', responsibility: 'Percent shares, checked to total 100.' },
    { name: 'BalanceSheet', responsibility: 'Netted pairwise debts and net positions.' },
    { name: 'DebtSimplifier', responsibility: 'Builds a short payment plan from net positions.' },
  ],
  relationships: [
    { from: 'ExpenseManager', to: 'SplitStrategy', kind: 'association', multiplicity: '1 → 3', why: 'One strategy per split type.' },
    { from: 'EqualSplit', to: 'SplitStrategy', kind: 'realization', multiplicity: '', why: 'One way to split.' },
    { from: 'ExactSplit', to: 'SplitStrategy', kind: 'realization', multiplicity: '', why: 'One way to split.' },
    { from: 'PercentSplit', to: 'SplitStrategy', kind: 'realization', multiplicity: '', why: 'One way to split.' },
    { from: 'ExpenseManager', to: 'BalanceSheet', kind: 'composition', multiplicity: '1 → 1', why: 'The manager owns the balances.' },
    { from: 'ExpenseManager', to: 'DebtSimplifier', kind: 'dependency', multiplicity: '', why: 'Created on demand to plan payments.' },
  ],
  model: {
    types: [
      t('mgr', 'ExpenseManager', 'class', ['addUser:expenses', 'expense:expenses', 'settle:expenses', 'balances:expenses', 'simplify:expenses'], [['strategies', 'split'], ['sheet', 'sheet']]),
      t('split', 'SplitStrategy', 'interface', ['shares:splitting']),
      t('eq', 'EqualSplit', 'class', ['shares:splitting'], [], ['split']),
      t('ex', 'ExactSplit', 'class', ['shares:splitting'], [], ['split']),
      t('pct', 'PercentSplit', 'class', ['shares:splitting'], [], ['split']),
      t('sheet', 'BalanceSheet', 'class', ['add:ledger', 'owed:ledger', 'lines:ledger', 'nets:ledger']),
      t('simp', 'DebtSimplifier', 'class', ['plan:settlement']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'SplitStrategy and its three splits', why: 'Each split type is a rule for producing shares; adding “by shares” or “by item” is a new class.' },
    { name: 'Netting ledger', where: 'BalanceSheet', why: 'Storing one signed number per pair means A→B and B→A debts cancel automatically.' },
  ],
  simulate,
  code: [
    { src: 'for (let i = 0; left > 0; i++, left--) base[i % base.length] = (base[i % base.length] ?? 0) + 1;', what: 'Leftover cents go one each to the first participants.', why: 'Shares must add up to the exact amount; flooring alone loses cents.', how: 'Deterministic, so everyone sees the same split.' },
    { src: "if (input.reduce((a, b) => a + b, 0) !== amount) throw new Error(`Exact shares must add up to ${String(amount)}`);", what: 'Exact shares are checked.', why: 'A mismatch would create or lose money.', how: 'Invalid input, so it throws.' },
    { src: 'const signed = debtor === a ? amount : -amount;', what: 'One signed number per pair.', why: 'Debts in opposite directions net out.', how: 'Pairs are stored in alphabetical order.' },
    { src: 'const amount = Math.min(-debtor.v, creditor.v);', what: 'Biggest debtor pays biggest creditor as much as possible.', why: 'Each step settles at least one person, so at most n−1 payments.', how: 'Repeats until no one is in debt.', alternative: 'Finding the true minimum number of payments is NP-hard; greedy is the usual practical answer.' },
    { src: 'if (amount > owed) return `refused: ${from} owes ${to} ${String(owed)}`;', what: 'No overpaying through a settlement.', why: 'Settlements reduce debt; they should not create new debt the other way.', how: 'Compares with the current pairwise debt.' },
  ],
  sample: [...trio, dinner, taxi, { op: 'balances' }, { op: 'simplify' }],
  cases: [
    { name: 'equal and exact, then simplify', kind: 'example', input: [...trio, dinner, taxi, { op: 'balances' }, { op: 'simplify' }], expected: [...trioOut, ...twoOut, 'bo owes ana 200; cy owes ana 300; cy owes bo 200', 'cy pays ana 500'], why: 'bo’s debts net to zero, so one payment settles everything.' },
    { name: 'rounding and percentages', kind: 'edge', input: [...trio, { op: 'expense', paidBy: 'ana', amount: 100, split: 'equal', among: ['ana', 'bo', 'cy'] }, { op: 'expense', paidBy: 'cy', amount: 201, split: 'percent', among: ['ana', 'bo'], shares: [50, 50] }, { op: 'balances' }], expected: [...trioOut, 'ana paid 100: ana 34, bo 33, cy 33', 'cy paid 201: ana 101, bo 100', 'bo owes ana 33; ana owes cy 68; bo owes cy 100'], why: 'Remainder cents go to the first participant; ana and cy net 101 − 33.' },
    { name: 'settlements cannot overpay', kind: 'failure', input: [...trio, dinner, taxi, { op: 'settle', from: 'bo', to: 'ana', amount: 200 }, { op: 'settle', from: 'bo', to: 'ana', amount: 50 }, { op: 'balances' }, { op: 'settle', from: 'cy', to: 'ana', amount: 300 }, { op: 'settle', from: 'cy', to: 'bo', amount: 200 }, { op: 'balances' }], expected: [...trioOut, ...twoOut, 'bo paid ana 200', 'refused: bo owes ana 0', 'cy owes ana 300; cy owes bo 200', 'cy paid ana 300', 'cy paid bo 200', 'all settled'], why: 'Settlements reduce debt to exactly zero and no further.' },
  ],
  invalid: [
    { name: 'exact shares do not add up', input: [...trio, { op: 'expense', paidBy: 'ana', amount: 300, split: 'exact', among: ['bo', 'cy'], shares: [100, 100] }], error: 'must add up to 300', why: 'Money cannot vanish.' },
    { name: 'percentages not 100', input: [...trio, { op: 'expense', paidBy: 'ana', amount: 300, split: 'percent', among: ['bo', 'cy'], shares: [50, 40] }], error: 'add up to 100', why: 'Percent splits must cover the whole amount.' },
    { name: 'unknown user', input: [...trio, { op: 'expense', paidBy: 'zed', amount: 10, split: 'equal', among: ['ana'] }], error: 'Unknown user', why: 'Only group members share expenses.' },
  ],
  edgeCases: ['Payer is the only participant (no debt).', 'Amount not divisible by the number of people.', 'Debts in both directions between the same pair.', 'Simplifying when everything is settled.'],
  extensions: ['Groups with their own balances.', 'Split by shares (2:1:1) or by item.', 'Multi-currency expenses with conversion at entry.'],
  alternatives: [
    { name: 'Store every expense and recompute balances on demand', tradeoff: 'Full history and easy edits; slower reads.' },
    { name: 'Net position per person only', tradeoff: 'Simple; loses who owes whom, which users expect to see.' },
  ],
  tradeoffs: [
    { decision: 'Simplification', chose: 'Greedy', gaveUp: 'The provably minimal number of payments.' },
    { decision: 'Rounding', chose: 'First participants get extra cents', gaveUp: 'Rotating or random fairness.' },
  ],
  hints: ['If A owes B 5 and B owes A 3, what should the app show?', 'How do you split 100 cents three ways and still total 100?', 'A strategy per split type, one signed number per pair, and greedy simplification on net positions.'],
  rubric: [
    { dimension: 'Correctness of money', weak: 'Floats and lost cents.', solid: 'Integers.', strong: 'Integers with exact remainder distribution and validation.' },
    { dimension: 'Split types', weak: 'Switch in one method.', solid: 'Separate methods.', strong: 'Strategy classes.' },
    { dimension: 'Balances', weak: 'Lists of raw debts.', solid: 'Pairwise sums.', strong: 'Netted pairs plus net positions.' },
    { dimension: 'Simplification', weak: 'None.', solid: 'Greedy.', strong: 'Greedy with its bound and limits explained.' },
  ],
  requirementChanges: [
    { change: 'Expenses can be edited or deleted.', impact: 'Balances must be reversible.', response: 'Store Expense records with their shares; an edit posts the negation of the old shares and the new ones.' },
    { change: 'Split by shares (e.g. 2:1:1).', impact: 'A new split type.', response: 'SharesSplit using the same spread() helper with the given weights.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: '100 split equally among 3 (ana first). ana’s share?', options: ['33', '34', '33.33'], answer: 1, why: 'Floor gives 33 each, the leftover cent goes to the first participant.' },
    { competency: 'conceptual', prompt: 'Why store one signed number per pair instead of two?', answer: 'Opposite debts cancel automatically, so the balance shown is always the net amount and there is one source of truth.', why: 'Netting.' },
  ],
};
