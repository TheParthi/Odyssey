# Planted bug: the fee is charged once per order instead of once per trade, so an order filled by two trades pays one fee.
# Online Stock Brokerage System (lld-46): the reference design in Python.
# Price-time priority order book; trades settle at the resting order's price; funds are held on acceptance.
from abc import ABC, abstractmethod
from dataclasses import dataclass

_MISSING = object()


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class Account:
    def __init__(self, name, cash, holdings):
        self.name = name
        self.cash = cash
        self.held_cash = 0
        self.shares = dict(holdings)
        self.held_shares = {}

    def available_cash(self):
        return self.cash - self.held_cash

    def available_shares(self, symbol):
        return self.shares.get(symbol, 0) - self.held_shares.get(symbol, 0)

    def hold(self, cash, symbol, shares):
        """Funds and shares are held when an order is accepted, so a resting order can always settle."""
        self.held_cash += cash
        self.held_shares[symbol] = self.held_shares.get(symbol, 0) + shares

    def settle(self, symbol, cash_delta, shares_delta, release_cash, release_shares):
        self.cash += cash_delta
        self.shares[symbol] = self.shares.get(symbol, 0) + shares_delta
        self.hold(-release_cash, symbol, -release_shares)

    def summary(self):
        pos = [
            f"{s} {q} (held {self.held_shares.get(s, 0)})"
            for s, q in sorted(((s, q) for s, q in self.shares.items() if q > 0), key=lambda e: e[0])
        ]
        return f"{self.name}: cash {self.cash} (held {self.held_cash}); {'no shares' if not pos else ', '.join(pos)}"


class Order(ABC):
    def __init__(self, id, account, side, symbol, qty):
        self.id = id
        self.account = account
        self.side = side
        self.symbol = symbol
        self.qty = qty
        self.remaining = qty

    @abstractmethod
    def crosses(self, price): ...

    @abstractmethod
    def can_rest(self): ...

    @abstractmethod
    def cash_per_share(self): ...

    @abstractmethod
    def describe(self): ...


class LimitOrder(Order):
    def __init__(self, id, account, side, symbol, qty, price):
        super().__init__(id, account, side, symbol, qty)
        self.price = price

    def crosses(self, price):
        return price <= self.price if self.side == "buy" else price >= self.price

    def can_rest(self):
        return True

    def cash_per_share(self):
        """Cash held per share for a buy (0 when the price is not known in advance)."""
        return self.price if self.side == "buy" else 0

    def describe(self):
        return f"{self.side} {self.qty} {self.symbol} @ {self.price}"


class MarketOrder(Order):
    def crosses(self, price):
        return True

    def can_rest(self):
        return False

    def cash_per_share(self):
        return 0

    def describe(self):
        return f"market {self.side} {self.qty} {self.symbol}"


@dataclass
class Trade:
    maker: Order
    qty: int
    price: int

    def text(self):
        return f"{self.qty} @ {self.price} ({self.maker.id})"


class OrderBook:
    def __init__(self, symbol):
        self.symbol = symbol
        self.bids = []
        self.asks = []

    def add(self, o):
        lst = self.bids if o.side == "buy" else self.asks

        def better(a):
            return a.price > o.price if o.side == "buy" else a.price < o.price

        # Insert after every order at a better or equal price: equal prices keep arrival order (time priority).
        i = 0
        while i < len(lst) and (better(lst[i]) or lst[i].price == o.price):
            i += 1
        lst.insert(i, o)

    def opposite(self, side):
        return self.asks if side == "buy" else self.bids

    def remove(self, o):
        lst = self.bids if o.side == "buy" else self.asks
        if o not in lst:
            return False
        lst.remove(o)
        return True

    def describe(self):
        def show(l):
            return "none" if not l else ", ".join(f"{o.remaining} @ {o.price} ({o.id})" for o in l)

        return f"{self.symbol} bids: {show(self.bids)}; asks: {show(self.asks)}"


class FeePolicy(ABC):
    """How much the seller pays out of one trade's proceeds."""

    @abstractmethod
    def charge(self, proceeds): ...


class NoFee(FeePolicy):
    def charge(self, proceeds):
        return 0


class FlatFee(FeePolicy):
    def __init__(self, amount):
        self.amount = amount

    def charge(self, proceeds):
        """Never more than the trade brings in, so the seller's cash cannot go below what it was."""
        return min(self.amount, proceeds)


class MatchingEngine:
    def __init__(self):
        self.fee_policy: FeePolicy = NoFee()
        self.fees = 0
        self.fee_paid = set()

    def match(self, incoming: Order, book):
        trades = []
        resting = book.opposite(incoming.side)
        while incoming.remaining > 0:
            if not resting:
                break
            best = resting[0]
            if not incoming.crosses(best.price):
                break
            # Self-trade prevention: never trade with yourself; the newer order's remainder is cancelled.
            if best.account is incoming.account:
                return trades, True
            qty = min(incoming.remaining, best.remaining)
            if incoming.side == "buy" and incoming.cash_per_share() == 0:
                qty = min(qty, incoming.account.available_cash() // best.price)
            if qty == 0:
                break
            self.settle(incoming, best, qty, best.price)
            trades.append(Trade(best, qty, best.price))
            if best.remaining == 0:
                book.remove(best)
        return trades, False

    def settle(self, a, b, qty, price):
        """Trades happen at the resting (maker) order's price."""
        buy, sell = (a, b) if a.side == "buy" else (b, a)
        buy.account.settle(buy.symbol, -qty * price, qty, qty * buy.cash_per_share(), 0)
        fee = 0 if id(sell) in self.fee_paid else self.fee_policy.charge(qty * price)
        self.fee_paid.add(id(sell))
        self.fees += fee
        sell.account.settle(sell.symbol, qty * price - fee, -qty, 0, qty)
        a.remaining -= qty
        b.remaining -= qty


class Brokerage:
    def __init__(self):
        self.accounts = {}
        self.books = {}
        self.open = {}
        self.engine = MatchingEngine()
        self.seq = 0

    def open_account(self, name, cash, holdings):
        if name in self.accounts:
            raise ValueError(f"Account {name} exists")
        self.accounts[name] = Account(name, cash, holdings)
        pos = "".join(f", {s} {q}" for s, q in holdings.items())
        return f"{name} opened with {cash} cash{pos}"

    def place(self, user, side, symbol, qty, price):
        acc = self.account(user)
        if not is_int(qty) or qty < 1:
            raise ValueError("Quantity must be a positive integer")
        if price is not None and (not is_int(price) or price < 1):
            raise ValueError("Price must be a positive integer")
        cash_needed = qty * price if side == "buy" and price is not None else 0
        if cash_needed > acc.available_cash():
            return f"refused: insufficient funds (need {cash_needed}, available {acc.available_cash()})"
        if side == "sell" and qty > acc.available_shares(symbol):
            return f"refused: insufficient {symbol} shares (need {qty}, available {acc.available_shares(symbol)})"
        self.seq += 1
        id = f"o{self.seq}"
        order = MarketOrder(id, acc, side, symbol, qty) if price is None else LimitOrder(id, acc, side, symbol, qty, price)
        acc.hold(cash_needed, symbol, qty if side == "sell" else 0)
        book = self.book(symbol)
        trades, self_trade = self.engine.match(order, book)
        parts = []
        if trades:
            parts.append(f"filled {', '.join(x.text() for x in trades)}")
        if order.remaining > 0:
            if not self_trade and isinstance(order, LimitOrder) and order.can_rest():
                book.add(order)
                self.open[id] = order
                parts.append(f"resting {order.remaining}")
            else:
                left = order.remaining
                self.release(order)
                if self_trade:
                    parts.append(f"self-trade prevented, {left} cancelled")
                elif trades:
                    parts.append(f"{left} unfilled, cancelled")
                else:
                    parts.append("no liquidity, cancelled")
        return f"{id} {order.describe()}: {'; '.join(parts)}"

    def cancel(self, user, id):
        acc = self.account(user)
        o = self.open.get(id)
        if o is None or o.remaining == 0:
            return f"refused: {id} is not open"
        if o.account is not acc:
            return f"refused: {id} belongs to {o.account.name}"
        self.book(o.symbol).remove(o)
        del self.open[id]
        left = o.remaining
        self.release(o)
        return f"{id} cancelled ({left} unfilled released)"

    def book_of(self, symbol):
        return self.book(symbol).describe()

    def set_fee(self, amount):
        if not is_int(amount) or amount < 0:
            raise ValueError("Fee must be a non-negative integer")
        self.engine.fee_policy = NoFee() if amount == 0 else FlatFee(amount)
        return f"fee {int(amount)} per trade (seller pays)"

    def fees(self):
        return f"fees collected {self.engine.fees}"

    def portfolio(self, user):
        return self.account(user).summary()

    def release(self, o):
        o.account.hold(-o.remaining * o.cash_per_share(), o.symbol, -o.remaining if o.side == "sell" else 0)
        o.remaining = 0

    def book(self, symbol):
        b = self.books.get(symbol)
        if b is None:
            b = OrderBook(symbol)
            self.books[symbol] = b
        return b

    def account(self, name):
        a = self.accounts.get(name)
        if a is None:
            raise ValueError(f"Unknown account {name}")
        return a


def simulate(script):
    b = Brokerage()
    out = []
    for o in script:
        op = o["op"]
        if op == "account":
            holdings = o.get("holdings")
            out.append(b.open_account(o["name"], o["cash"], {} if holdings is None else holdings))
        elif op == "limit":
            # A limit order without a price is invalid (not a market order).
            price = o.get("price", _MISSING)
            out.append(b.place(o["user"], o["side"], o["symbol"], o.get("qty"), price))
        elif op == "market":
            out.append(b.place(o["user"], o["side"], o["symbol"], o.get("qty"), None))
        elif op == "cancel":
            out.append(b.cancel(o["user"], o["order"]))
        elif op == "book":
            out.append(b.book_of(o["symbol"]))
        elif op == "portfolio":
            out.append(b.portfolio(o["user"]))
        elif op == "fee":
            out.append(b.set_fee(o.get("amount")))
        elif op == "fees":
            out.append(b.fees())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
