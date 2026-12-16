import { lldCredit, t, type LldProblem } from '../types.js';

export type Side = 'buy' | 'sell';

export type BrokerOp =
  | { readonly op: 'account'; readonly name: string; readonly cash: number; readonly holdings?: Readonly<Record<string, number>> }
  | { readonly op: 'limit'; readonly user: string; readonly side: Side; readonly symbol: string; readonly qty: number; readonly price: number }
  | { readonly op: 'market'; readonly user: string; readonly side: Side; readonly symbol: string; readonly qty: number }
  | { readonly op: 'cancel'; readonly user: string; readonly order: string }
  | { readonly op: 'book'; readonly symbol: string }
  | { readonly op: 'portfolio'; readonly user: string };

class Account {
  private cash: number;
  private heldCash = 0;
  private readonly shares = new Map<string, number>();
  private readonly heldShares = new Map<string, number>();
  constructor(readonly name: string, cash: number, holdings: Readonly<Record<string, number>>) {
    this.cash = cash;
    for (const [s, q] of Object.entries(holdings)) this.shares.set(s, q);
  }
  availableCash(): number {
    return this.cash - this.heldCash;
  }
  availableShares(symbol: string): number {
    return (this.shares.get(symbol) ?? 0) - (this.heldShares.get(symbol) ?? 0);
  }
  /** Funds and shares are held when an order is accepted, so a resting order can always settle. */
  hold(cash: number, symbol: string, shares: number): void {
    this.heldCash += cash;
    this.heldShares.set(symbol, (this.heldShares.get(symbol) ?? 0) + shares);
  }
  settle(symbol: string, cashDelta: number, sharesDelta: number, releaseCash: number, releaseShares: number): void {
    this.cash += cashDelta;
    this.shares.set(symbol, (this.shares.get(symbol) ?? 0) + sharesDelta);
    this.hold(-releaseCash, symbol, -releaseShares);
  }
  summary(): string {
    const pos = [...this.shares.entries()]
      .filter(([, q]) => q > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([s, q]) => `${s} ${String(q)} (held ${String(this.heldShares.get(s) ?? 0)})`);
    return `${this.name}: cash ${String(this.cash)} (held ${String(this.heldCash)}); ${pos.length === 0 ? 'no shares' : pos.join(', ')}`;
  }
}

abstract class Order {
  remaining: number;
  constructor(readonly id: string, readonly account: Account, readonly side: Side, readonly symbol: string, readonly qty: number) {
    this.remaining = qty;
  }
  abstract crosses(price: number): boolean;
  abstract canRest(): boolean;
  /** Cash held per share for a buy (0 when the price is not known in advance). */
  abstract cashPerShare(): number;
  abstract describe(): string;
}

class LimitOrder extends Order {
  constructor(id: string, account: Account, side: Side, symbol: string, qty: number, readonly price: number) {
    super(id, account, side, symbol, qty);
  }
  override crosses(price: number): boolean {
    return this.side === 'buy' ? price <= this.price : price >= this.price;
  }
  override canRest(): boolean {
    return true;
  }
  override cashPerShare(): number {
    return this.side === 'buy' ? this.price : 0;
  }
  override describe(): string {
    return `${this.side} ${String(this.qty)} ${this.symbol} @ ${String(this.price)}`;
  }
}

class MarketOrder extends Order {
  override crosses(): boolean {
    return true;
  }
  override canRest(): boolean {
    return false;
  }
  override cashPerShare(): number {
    return 0;
  }
  override describe(): string {
    return `market ${this.side} ${String(this.qty)} ${this.symbol}`;
  }
}

class Trade {
  constructor(readonly maker: Order, readonly qty: number, readonly price: number) {}
  text(): string {
    return `${String(this.qty)} @ ${String(this.price)} (${this.maker.id})`;
  }
}

/** Resting limit orders for one symbol, kept in price-time priority. */
class OrderBook {
  private readonly bids: LimitOrder[] = [];
  private readonly asks: LimitOrder[] = [];
  constructor(readonly symbol: string) {}
  add(o: LimitOrder): void {
    const list = o.side === 'buy' ? this.bids : this.asks;
    const better = (a: LimitOrder): boolean => (o.side === 'buy' ? a.price > o.price : a.price < o.price);
    // Insert after every order at a better or equal price: equal prices keep arrival order (time priority).
    let i = 0;
    while (i < list.length && (better(list[i] as LimitOrder) || (list[i] as LimitOrder).price === o.price)) i += 1;
    list.splice(i, 0, o);
  }
  opposite(side: Side): LimitOrder[] {
    return side === 'buy' ? this.asks : this.bids;
  }
  remove(o: LimitOrder): boolean {
    const list = o.side === 'buy' ? this.bids : this.asks;
    const i = list.indexOf(o);
    if (i < 0) return false;
    list.splice(i, 1);
    return true;
  }
  describe(): string {
    const show = (l: LimitOrder[]): string => (l.length === 0 ? 'none' : l.map((o) => `${String(o.remaining)} @ ${String(o.price)} (${o.id})`).join(', '));
    return `${this.symbol} bids: ${show(this.bids)}; asks: ${show(this.asks)}`;
  }
}

class MatchingEngine {
  match(incoming: Order, book: OrderBook): { readonly trades: Trade[]; readonly selfTrade: boolean } {
    const trades: Trade[] = [];
    const resting = book.opposite(incoming.side);
    while (incoming.remaining > 0) {
      const best = resting[0];
      if (best === undefined || !incoming.crosses(best.price)) break;
      // Self-trade prevention: never trade with yourself; the newer order's remainder is cancelled.
      if (best.account === incoming.account) return { trades, selfTrade: true };
      let qty = Math.min(incoming.remaining, best.remaining);
      if (incoming.side === 'buy' && incoming.cashPerShare() === 0) qty = Math.min(qty, Math.floor(incoming.account.availableCash() / best.price));
      if (qty === 0) break;
      this.settle(incoming, best, qty, best.price);
      trades.push(new Trade(best, qty, best.price));
      if (best.remaining === 0) book.remove(best);
    }
    return { trades, selfTrade: false };
  }

  /** Trades happen at the resting (maker) order's price. */
  private settle(a: Order, b: Order, qty: number, price: number): void {
    const [buy, sell] = a.side === 'buy' ? [a, b] : [b, a];
    buy.account.settle(buy.symbol, -qty * price, qty, qty * buy.cashPerShare(), 0);
    sell.account.settle(sell.symbol, qty * price, -qty, 0, qty);
    a.remaining -= qty;
    b.remaining -= qty;
  }
}

class Brokerage {
  private readonly accounts = new Map<string, Account>();
  private readonly books = new Map<string, OrderBook>();
  private readonly open = new Map<string, LimitOrder>();
  private readonly engine = new MatchingEngine();
  private seq = 0;

  openAccount(name: string, cash: number, holdings: Readonly<Record<string, number>>): string {
    if (this.accounts.has(name)) throw new Error(`Account ${name} exists`);
    this.accounts.set(name, new Account(name, cash, holdings));
    const pos = Object.entries(holdings).map(([s, q]) => `, ${s} ${String(q)}`).join('');
    return `${name} opened with ${String(cash)} cash${pos}`;
  }

  place(user: string, side: Side, symbol: string, qty: number, price: number | null): string {
    const acc = this.account(user);
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive integer');
    if (price !== null && (!Number.isInteger(price) || price < 1)) throw new Error('Price must be a positive integer');
    const cashNeeded = side === 'buy' && price !== null ? qty * price : 0;
    if (cashNeeded > acc.availableCash()) return `refused: insufficient funds (need ${String(cashNeeded)}, available ${String(acc.availableCash())})`;
    if (side === 'sell' && qty > acc.availableShares(symbol)) return `refused: insufficient ${symbol} shares (need ${String(qty)}, available ${String(acc.availableShares(symbol))})`;
    this.seq += 1;
    const id = `o${String(this.seq)}`;
    const order = price === null ? new MarketOrder(id, acc, side, symbol, qty) : new LimitOrder(id, acc, side, symbol, qty, price);
    acc.hold(cashNeeded, symbol, side === 'sell' ? qty : 0);
    const book = this.book(symbol);
    const { trades, selfTrade } = this.engine.match(order, book);
    const parts: string[] = [];
    if (trades.length > 0) parts.push(`filled ${trades.map((x) => x.text()).join(', ')}`);
    if (order.remaining > 0) {
      if (!selfTrade && order instanceof LimitOrder && order.canRest()) {
        book.add(order);
        this.open.set(id, order);
        parts.push(`resting ${String(order.remaining)}`);
      } else {
        const left = order.remaining;
        this.release(order);
        parts.push(selfTrade ? `self-trade prevented, ${String(left)} cancelled` : trades.length > 0 ? `${String(left)} unfilled, cancelled` : 'no liquidity, cancelled');
      }
    }
    return `${id} ${order.describe()}: ${parts.join('; ')}`;
  }

  cancel(user: string, id: string): string {
    const acc = this.account(user);
    const o = this.open.get(id);
    if (o === undefined || o.remaining === 0) return `refused: ${id} is not open`;
    if (o.account !== acc) return `refused: ${id} belongs to ${o.account.name}`;
    this.book(o.symbol).remove(o);
    this.open.delete(id);
    const left = o.remaining;
    this.release(o);
    return `${id} cancelled (${String(left)} unfilled released)`;
  }

  bookOf(symbol: string): string {
    return this.book(symbol).describe();
  }

  portfolio(user: string): string {
    return this.account(user).summary();
  }

  private release(o: Order): void {
    o.account.hold(-o.remaining * o.cashPerShare(), o.symbol, o.side === 'sell' ? -o.remaining : 0);
    o.remaining = 0;
  }

  private book(symbol: string): OrderBook {
    let b = this.books.get(symbol);
    if (b === undefined) {
      b = new OrderBook(symbol);
      this.books.set(symbol, b);
    }
    return b;
  }

  private account(name: string): Account {
    const a = this.accounts.get(name);
    if (a === undefined) throw new Error(`Unknown account ${name}`);
    return a;
  }
}

function simulate(ops: ReadonlyArray<BrokerOp>): string[] {
  const b = new Brokerage();
  return ops.map((o) => {
    switch (o.op) {
      case 'account':
        return b.openAccount(o.name, o.cash, o.holdings ?? {});
      case 'limit':
        return b.place(o.user, o.side, o.symbol, o.qty, o.price);
      case 'market':
        return b.place(o.user, o.side, o.symbol, o.qty, null);
      case 'cancel':
        return b.cancel(o.user, o.order);
      case 'book':
        return b.bookOf(o.symbol);
      case 'portfolio':
        return b.portfolio(o.user);
    }
  });
}

const source = { number: 46, title: 'Online Stock Brokerage System', level: 'Hard', origin: 'added-from-public-list' } as const;
const SETUP: BrokerOp[] = [
  { op: 'account', name: 'ana', cash: 10000 },
  { op: 'account', name: 'bo', cash: 0, holdings: { ACME: 50 } },
  { op: 'account', name: 'cy', cash: 1000, holdings: { ACME: 10 } },
];
const SETUP_LINES = ['ana opened with 10000 cash', 'bo opened with 0 cash, ACME 50', 'cy opened with 1000 cash, ACME 10'];
const limit = (user: string, side: Side, qty: number, price: number): BrokerOp => ({ op: 'limit', user, side, symbol: 'ACME', qty, price });
const market = (user: string, side: Side, qty: number): BrokerOp => ({ op: 'market', user, side, symbol: 'ACME', qty });

export const l46: LldProblem<ReadonlyArray<BrokerOp>, string[]> = {
  id: 'lld-46',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — online stock brokerage system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/online-stock-brokerage-system.md' },
    { label: 'Grokking OOD (tssovi) — design an online stock brokerage system', url: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-an-online-stock-brokerage-system.md' },
  ]),
  statement:
    'Design the trading core of an online brokerage: accounts with cash and shares, limit and market orders to buy or sell, a per-symbol order book matched by price-time priority with partial fills at the resting order’s price, funds and shares held when an order is accepted and released on fill or cancel, market orders that never rest (a market buy stops when cash runs out), and self-trade prevention.',
  functional: ['Open accounts with cash and holdings.', 'Place limit and market orders; refuse when funds or shares are insufficient.', 'Match by price, then time; partial fills; trade at the maker’s price.', 'Cancel open orders (owner only) and release what was held.', 'Show the order book and each portfolio.'],
  nonFunctional: ['Cash and shares always reconcile: nothing can be spent twice.', 'Deterministic matching.', 'Order types can be added without changing the engine loop.'],
  clarifying: [
    { question: 'At what price does a trade happen?', assumption: 'The resting (maker) order’s price.' },
    { question: 'What happens to an unfilled market order?', assumption: 'The remainder is cancelled (immediate-or-cancel).' },
    { question: 'What if an order would match the same account?', assumption: 'Cancel the newer order’s remainder (self-trade prevention).' },
  ],
  entities: [
    { name: 'Brokerage', responsibility: 'Accounts, books, ids; validation and holds.' },
    { name: 'Account', responsibility: 'Cash, shares and what is held for open orders.' },
    { name: 'Order', responsibility: 'Common order state; abstract pricing behaviour.' },
    { name: 'LimitOrder', responsibility: 'Has a price; may rest.' },
    { name: 'MarketOrder', responsibility: 'Any price; never rests.' },
    { name: 'OrderBook', responsibility: 'Bids and asks in price-time priority.' },
    { name: 'MatchingEngine', responsibility: 'Matches an incoming order and settles trades.' },
    { name: 'Trade', responsibility: 'One fill: maker, quantity, price.' },
  ],
  relationships: [
    { from: 'Brokerage', to: 'Account', kind: 'composition', multiplicity: '1 → 0..*', why: 'Customer accounts.' },
    { from: 'Brokerage', to: 'OrderBook', kind: 'composition', multiplicity: '1 → 0..* (per symbol)', why: 'One book per traded symbol.' },
    { from: 'Brokerage', to: 'MatchingEngine', kind: 'composition', multiplicity: '1 → 1', why: 'Does the matching.' },
    { from: 'OrderBook', to: 'LimitOrder', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Only limit orders rest.' },
    { from: 'Order', to: 'Account', kind: 'association', multiplicity: '0..* → 1', why: 'Who placed it and pays.' },
    { from: 'LimitOrder', to: 'Order', kind: 'inheritance', multiplicity: '', why: 'Priced order.' },
    { from: 'MarketOrder', to: 'Order', kind: 'inheritance', multiplicity: '', why: 'Unpriced order.' },
    { from: 'Trade', to: 'Order', kind: 'association', multiplicity: '0..* → 1', why: 'The maker order filled.' },
    { from: 'MatchingEngine', to: 'Trade', kind: 'dependency', multiplicity: '', why: 'Creates one per fill.' },
  ],
  model: {
    types: [
      t('broker', 'Brokerage', 'class', ['openAccount:accounts', 'place:orders', 'cancel:orders', 'bookOf:views', 'portfolio:views', '-release:holds'], [['accounts', 'acc'], ['books', 'book'], ['engine', 'engine']]),
      t('acc', 'Account', 'class', ['availableCash:holds', 'availableShares:holds', 'hold:holds', 'settle:settlement', 'summary:views']),
      t('order', 'Order', 'abstract', ['crosses:pricing', 'canRest:pricing', 'cashPerShare:holds', 'describe:views'], [['account', 'acc']]),
      t('limit', 'LimitOrder', 'class', ['crosses:pricing', 'canRest:pricing'], [], ['order']),
      t('market', 'MarketOrder', 'class', ['crosses:pricing', 'canRest:pricing'], [], ['order']),
      t('book', 'OrderBook', 'class', ['add:book', 'opposite:book', 'remove:book', 'describe:views'], [['bids', 'limit'], ['asks', 'limit']]),
      t('engine', 'MatchingEngine', 'class', ['match:matching', '-settle:settlement']),
      t('trade', 'Trade', 'class', ['text:views'], [['maker', 'order']]),
    ],
  },
  patterns: [
    { name: 'Template / polymorphism', where: 'Order → LimitOrder, MarketOrder', why: 'The engine asks crosses/canRest; new types (stop, IOC limit) slot in.' },
    { name: 'Reservation (hold) pattern', where: 'Account.hold / settle', why: 'Prevents spending the same cash or shares on two orders.' },
    { name: 'Price-time priority queue', where: 'OrderBook.add', why: 'Fair, deterministic matching.' },
  ],
  simulate,
  code: [
    { src: '/** Funds and shares are held when an order is accepted, so a resting order can always settle. */', what: 'Holds at acceptance.', why: 'Otherwise two orders could promise the same money.', how: 'Available = owned − held.' },
    { src: '// Insert after every order at a better or equal price: equal prices keep arrival order (time priority).', what: 'Price-time priority.', why: 'Earlier orders at the same price fill first.', how: 'Linear insert; a heap or tree map at scale.' },
    { src: '// Self-trade prevention: never trade with yourself; the newer order\'s remainder is cancelled.', what: 'Self-trade prevention.', why: 'Wash trades are prohibited.', how: 'Stop matching and cancel the rest of the incoming order.' },
    { src: 'if (incoming.side === \'buy\' && incoming.cashPerShare() === 0) qty = Math.min(qty, Math.floor(incoming.account.availableCash() / best.price));', what: 'Market buy affordability.', why: 'A market buy has no price to hold in advance.', how: 'Each fill is capped by the cash still available.' },
    { src: 'buy.account.settle(buy.symbol, -qty * price, qty, qty * buy.cashPerShare(), 0);', what: 'Buyer settlement.', why: 'A limit buy filled below its price gets the difference back.', how: 'Release qty × limit, pay qty × trade price.' },
  ],
  sample: [...SETUP, limit('bo', 'sell', 20, 100), market('ana', 'buy', 5)],
  cases: [
    {
      name: 'limit buy sweeps two price levels',
      kind: 'example',
      input: [...SETUP, limit('bo', 'sell', 20, 100), limit('bo', 'sell', 20, 101), limit('ana', 'buy', 25, 101), { op: 'book', symbol: 'ACME' }, { op: 'portfolio', user: 'ana' }, { op: 'portfolio', user: 'bo' }, market('cy', 'buy', 5)],
      expected: [
        ...SETUP_LINES,
        'o1 sell 20 ACME @ 100: resting 20',
        'o2 sell 20 ACME @ 101: resting 20',
        'o3 buy 25 ACME @ 101: filled 20 @ 100 (o1), 5 @ 101 (o2)',
        'ACME bids: none; asks: 15 @ 101 (o2)',
        'ana: cash 7495 (held 0); ACME 25 (held 0)',
        'bo: cash 2505 (held 0); ACME 25 (held 15)',
        'o4 market buy 5 ACME: filled 5 @ 101 (o2)',
      ],
      why: 'ana held 2525 but paid 2000 + 505; the 20 bought at 100 released the extra 20. bo still has 15 shares held for o2.',
    },
    {
      name: 'time priority, cancel releases funds, self-trade prevention',
      kind: 'edge',
      input: [
        ...SETUP,
        limit('ana', 'buy', 10, 99),
        limit('cy', 'buy', 5, 99),
        limit('ana', 'buy', 5, 98),
        market('bo', 'sell', 12),
        { op: 'book', symbol: 'ACME' },
        { op: 'cancel', user: 'cy', order: 'o2' },
        { op: 'cancel', user: 'cy', order: 'o2' },
        { op: 'cancel', user: 'cy', order: 'o3' },
        { op: 'portfolio', user: 'cy' },
        limit('ana', 'sell', 5, 98),
        { op: 'portfolio', user: 'ana' },
      ],
      expected: [
        ...SETUP_LINES,
        'o1 buy 10 ACME @ 99: resting 10',
        'o2 buy 5 ACME @ 99: resting 5',
        'o3 buy 5 ACME @ 98: resting 5',
        'o4 market sell 12 ACME: filled 10 @ 99 (o1), 2 @ 99 (o2)',
        'ACME bids: 3 @ 99 (o2), 5 @ 98 (o3); asks: none',
        'o2 cancelled (3 unfilled released)',
        'refused: o2 is not open',
        'refused: o3 belongs to ana',
        'cy: cash 802 (held 0); ACME 12 (held 0)',
        'o5 sell 5 ACME @ 98: self-trade prevented, 5 cancelled',
        'ana: cash 9010 (held 490); ACME 10 (held 0)',
      ],
      why: 'o1 and o2 share the price 99, so o1 (earlier) fills first; ana’s sell would hit her own bid o3, so it is cancelled and her 5 shares are released.',
    },
    {
      name: 'insufficient funds and shares, no liquidity, market buy limited by cash',
      kind: 'failure',
      input: [
        ...SETUP,
        limit('cy', 'buy', 20, 60),
        limit('cy', 'sell', 11, 100),
        market('ana', 'buy', 5),
        limit('bo', 'sell', 30, 40),
        market('cy', 'buy', 30),
        limit('cy', 'sell', 36, 50),
        { op: 'cancel', user: 'ana', order: 'o1' },
        { op: 'portfolio', user: 'cy' },
        { op: 'book', symbol: 'ACME' },
      ],
      expected: [
        ...SETUP_LINES,
        'refused: insufficient funds (need 1200, available 1000)',
        'refused: insufficient ACME shares (need 11, available 10)',
        'o1 market buy 5 ACME: no liquidity, cancelled',
        'o2 sell 30 ACME @ 40: resting 30',
        'o3 market buy 30 ACME: filled 25 @ 40 (o2); 5 unfilled, cancelled',
        'refused: insufficient ACME shares (need 36, available 35)',
        'refused: o1 is not open',
        'cy: cash 0 (held 0); ACME 35 (held 0)',
        'ACME bids: none; asks: 5 @ 40 (o2)',
      ],
      why: 'cy’s 1000 buys only 25 shares at 40; the market order never rests, so its remainder is cancelled.',
    },
  ],
  invalid: [
    { name: 'zero quantity', input: [...SETUP, limit('ana', 'buy', 0, 10)], error: 'positive integer', why: 'Nothing to trade.' },
    { name: 'unknown account', input: [market('zoe', 'buy', 1)], error: 'Unknown account', why: 'Accounts must exist.' },
    { name: 'duplicate account', input: [...SETUP, { op: 'account', name: 'ana', cash: 1 }], error: 'exists', why: 'Ids are unique.' },
  ],
  edgeCases: ['A limit order that fills completely on arrival (never rests).', 'Cancelling a partly filled order.', 'Market buy with no cash.', 'Many orders at one price (time order).'],
  extensions: ['Stop and stop-limit orders.', 'Good-till-cancelled vs day orders.', 'Trade notifications and an audit trail.', 'Settlement cycles (T+1) instead of instant settlement.'],
  alternatives: [
    { name: 'Check funds only at match time', tradeoff: 'Simpler; resting orders may become unfillable and must be dropped later.' },
    { name: 'Tree map of price levels with FIFO queues', tradeoff: 'O(log n) insert at scale; more code than a sorted list.' },
  ],
  tradeoffs: [
    { decision: 'Self-trade handling', chose: 'Cancel the newer order’s remainder', gaveUp: 'Cancel-oldest or decrement-both variants.' },
    { decision: 'Prices', chose: 'Whole units', gaveUp: 'Fractional ticks (would use integer paise/cents).' },
  ],
  hints: ['When should money be set aside for a buy order — at placement or at match?', 'Two orders at the same price: which fills first?', 'Account with holds, Order hierarchy (limit/market), OrderBook in price-time order, MatchingEngine trading at the maker’s price and settling both sides.'],
  rubric: [
    { dimension: 'Matching', weak: 'Exact price only.', solid: 'Price priority.', strong: 'Price-time priority, partial fills, maker price.' },
    { dimension: 'Money safety', weak: 'No checks.', solid: 'Checks at placement.', strong: 'Holds, release on fill/cancel, refunds of the price difference.' },
    { dimension: 'Order types', weak: 'Limit only.', solid: 'Limit + market.', strong: 'Polymorphic orders; market IOC with cash cap; self-trade prevention.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Book separated.', strong: 'Book, engine, accounts and orders with clear responsibilities.' },
  ],
  requirementChanges: [
    { change: 'Stop orders.', impact: 'Orders that activate on a trigger price.', response: 'A StopOrder held outside the book; on each trade, triggered stops become market/limit orders.' },
    { change: 'Fees per trade.', impact: 'Settlement changes.', response: 'A FeePolicy applied in settle; holds include the maximum fee.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Asks: 10 @ 100 (o1), 10 @ 100 (o2, later). A buy for 12 @ 100 arrives. How is it filled?', options: ['10 from o1, 2 from o2', '6 from each', '10 from o2, 2 from o1'], answer: 0, why: 'Time priority within a price.' },
    { competency: 'conceptual', prompt: 'Why hold cash when a limit buy is accepted rather than at match time?', answer: 'So the same cash cannot back two orders; a resting order is then guaranteed to settle when matched.', why: 'Reservation pattern.' },
  ],
};
