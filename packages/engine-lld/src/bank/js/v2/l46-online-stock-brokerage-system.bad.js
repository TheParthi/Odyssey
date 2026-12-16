// Planted bug: the fee is charged once per order instead of once per trade, so an order filled by two trades pays one fee.
// Online Stock Brokerage System (lld-46): the reference design in plain JavaScript.
// v2: requirement change "Fees per trade." A FeePolicy is applied in settle: the seller pays a flat fee out of each trade's proceeds.
// Price-time priority order book; trades settle at the resting order's price; funds are held on acceptance.

class Account {
  constructor(name, cash, holdings) {
    this.name = name;
    this.cash = cash;
    this.heldCash = 0;
    this.shares = new Map();
    this.heldShares = new Map();
    for (const [s, q] of Object.entries(holdings)) this.shares.set(s, q);
  }
  availableCash() {
    return this.cash - this.heldCash;
  }
  availableShares(symbol) {
    return (this.shares.get(symbol) ?? 0) - (this.heldShares.get(symbol) ?? 0);
  }
  // Funds and shares are held when an order is accepted, so a resting order can always settle.
  hold(cash, symbol, shares) {
    this.heldCash += cash;
    this.heldShares.set(symbol, (this.heldShares.get(symbol) ?? 0) + shares);
  }
  settle(symbol, cashDelta, sharesDelta, releaseCash, releaseShares) {
    this.cash += cashDelta;
    this.shares.set(symbol, (this.shares.get(symbol) ?? 0) + sharesDelta);
    this.hold(-releaseCash, symbol, -releaseShares);
  }
  summary() {
    const pos = [...this.shares.entries()]
      .filter(([, q]) => q > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([s, q]) => `${s} ${q} (held ${this.heldShares.get(s) ?? 0})`);
    return `${this.name}: cash ${this.cash} (held ${this.heldCash}); ${pos.length === 0 ? 'no shares' : pos.join(', ')}`;
  }
}

class Order {
  constructor(id, account, side, symbol, qty) {
    this.id = id;
    this.account = account;
    this.side = side;
    this.symbol = symbol;
    this.qty = qty;
    this.remaining = qty;
  }
}

class LimitOrder extends Order {
  constructor(id, account, side, symbol, qty, price) {
    super(id, account, side, symbol, qty);
    this.price = price;
  }
  crosses(price) {
    return this.side === 'buy' ? price <= this.price : price >= this.price;
  }
  canRest() {
    return true;
  }
  // Cash held per share for a buy (0 when the price is not known in advance).
  cashPerShare() {
    return this.side === 'buy' ? this.price : 0;
  }
  describe() {
    return `${this.side} ${this.qty} ${this.symbol} @ ${this.price}`;
  }
}

class MarketOrder extends Order {
  crosses() {
    return true;
  }
  canRest() {
    return false;
  }
  cashPerShare() {
    return 0;
  }
  describe() {
    return `market ${this.side} ${this.qty} ${this.symbol}`;
  }
}

class Trade {
  constructor(maker, qty, price) {
    this.maker = maker;
    this.qty = qty;
    this.price = price;
  }
  text() {
    return `${this.qty} @ ${this.price} (${this.maker.id})`;
  }
}

class OrderBook {
  constructor(symbol) {
    this.symbol = symbol;
    this.bids = [];
    this.asks = [];
  }
  add(o) {
    const list = o.side === 'buy' ? this.bids : this.asks;
    const better = (a) => (o.side === 'buy' ? a.price > o.price : a.price < o.price);
    // Insert after every order at a better or equal price: equal prices keep arrival order (time priority).
    let i = 0;
    while (i < list.length && (better(list[i]) || list[i].price === o.price)) i += 1;
    list.splice(i, 0, o);
  }
  opposite(side) {
    return side === 'buy' ? this.asks : this.bids;
  }
  remove(o) {
    const list = o.side === 'buy' ? this.bids : this.asks;
    const i = list.indexOf(o);
    if (i < 0) return false;
    list.splice(i, 1);
    return true;
  }
  describe() {
    const show = (l) => (l.length === 0 ? 'none' : l.map((o) => `${o.remaining} @ ${o.price} (${o.id})`).join(', '));
    return `${this.symbol} bids: ${show(this.bids)}; asks: ${show(this.asks)}`;
  }
}

class NoFee {
  charge() {
    return 0;
  }
}

class FlatFee {
  constructor(amount) {
    this.amount = amount;
  }
  // Never more than the trade brings in, so the seller's cash cannot go below what it was.
  charge(proceeds) {
    return Math.min(this.amount, proceeds);
  }
}

class MatchingEngine {
  constructor() {
    this.feePolicy = new NoFee();
    this.fees = 0;
  }
  match(incoming, book) {
    const trades = [];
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

  // Trades happen at the resting (maker) order's price.
  settle(a, b, qty, price) {
    const [buy, sell] = a.side === 'buy' ? [a, b] : [b, a];
    buy.account.settle(buy.symbol, -qty * price, qty, qty * buy.cashPerShare(), 0);
    const fee = sell.feePaid ? 0 : this.feePolicy.charge(qty * price);
    sell.feePaid = true;
    this.fees += fee;
    sell.account.settle(sell.symbol, qty * price - fee, -qty, 0, qty);
    a.remaining -= qty;
    b.remaining -= qty;
  }
}

class Brokerage {
  constructor() {
    this.accounts = new Map();
    this.books = new Map();
    this.open = new Map();
    this.engine = new MatchingEngine();
    this.seq = 0;
  }

  openAccount(name, cash, holdings) {
    if (this.accounts.has(name)) throw new Error(`Account ${name} exists`);
    this.accounts.set(name, new Account(name, cash, holdings));
    const pos = Object.entries(holdings).map(([s, q]) => `, ${s} ${q}`).join('');
    return `${name} opened with ${cash} cash${pos}`;
  }

  place(user, side, symbol, qty, price) {
    const acc = this.account(user);
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive integer');
    if (price !== null && (!Number.isInteger(price) || price < 1)) throw new Error('Price must be a positive integer');
    const cashNeeded = side === 'buy' && price !== null ? qty * price : 0;
    if (cashNeeded > acc.availableCash()) return `refused: insufficient funds (need ${cashNeeded}, available ${acc.availableCash()})`;
    if (side === 'sell' && qty > acc.availableShares(symbol)) return `refused: insufficient ${symbol} shares (need ${qty}, available ${acc.availableShares(symbol)})`;
    this.seq += 1;
    const id = `o${this.seq}`;
    const order = price === null ? new MarketOrder(id, acc, side, symbol, qty) : new LimitOrder(id, acc, side, symbol, qty, price);
    acc.hold(cashNeeded, symbol, side === 'sell' ? qty : 0);
    const book = this.book(symbol);
    const { trades, selfTrade } = this.engine.match(order, book);
    const parts = [];
    if (trades.length > 0) parts.push(`filled ${trades.map((x) => x.text()).join(', ')}`);
    if (order.remaining > 0) {
      if (!selfTrade && order instanceof LimitOrder && order.canRest()) {
        book.add(order);
        this.open.set(id, order);
        parts.push(`resting ${order.remaining}`);
      } else {
        const left = order.remaining;
        this.release(order);
        parts.push(selfTrade ? `self-trade prevented, ${left} cancelled` : trades.length > 0 ? `${left} unfilled, cancelled` : 'no liquidity, cancelled');
      }
    }
    return `${id} ${order.describe()}: ${parts.join('; ')}`;
  }

  cancel(user, id) {
    const acc = this.account(user);
    const o = this.open.get(id);
    if (o === undefined || o.remaining === 0) return `refused: ${id} is not open`;
    if (o.account !== acc) return `refused: ${id} belongs to ${o.account.name}`;
    this.book(o.symbol).remove(o);
    this.open.delete(id);
    const left = o.remaining;
    this.release(o);
    return `${id} cancelled (${left} unfilled released)`;
  }

  bookOf(symbol) {
    return this.book(symbol).describe();
  }

  portfolio(user) {
    return this.account(user).summary();
  }

  release(o) {
    o.account.hold(-o.remaining * o.cashPerShare(), o.symbol, o.side === 'sell' ? -o.remaining : 0);
    o.remaining = 0;
  }

  book(symbol) {
    let b = this.books.get(symbol);
    if (b === undefined) {
      b = new OrderBook(symbol);
      this.books.set(symbol, b);
    }
    return b;
  }

  account(name) {
    const a = this.accounts.get(name);
    if (a === undefined) throw new Error(`Unknown account ${name}`);
    return a;
  }
}

function setFee(b, amount) {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('Fee must be a non-negative integer');
  b.engine.feePolicy = amount === 0 ? new NoFee() : new FlatFee(amount);
  return `fee ${amount} per trade (seller pays)`;
}

function simulate(script) {
  const b = new Brokerage();
  return script.map((o) => {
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
      case 'fee':
        return setFee(b, o.amount);
      case 'fees':
        return `fees collected ${b.engine.fees}`;
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
