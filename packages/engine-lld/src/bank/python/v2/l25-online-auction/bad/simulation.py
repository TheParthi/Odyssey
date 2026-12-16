# Planted bug: listing a charity auction switches the whole house to hard close, so ordinary auctions lose anti-sniping too.
# Online Auction (lld-25): the reference design in Python.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


@dataclass
class Bid:
    """A proxy bid: the most this bidder is willing to pay. The visible price is computed, never the max itself."""
    bidder: str
    max: int
    at: int

    def beats(self, other):
        return self.max > other.max


@dataclass
class Placed:
    text: str
    outbid: str | None


class AuctionListener(ABC):
    @abstractmethod
    def on_outbid(self, auction_id, bidder): ...


class OutbidNotifier(AuctionListener):
    def on_outbid(self, auction_id, bidder):
        return f"notify {bidder}: outbid on {auction_id}"


class ExtensionPolicy(ABC):
    @abstractmethod
    def new_close(self, closes_at, bid_at): ...


class NoExtension(ExtensionPolicy):
    """Charity auctions close exactly on time: a late bid never moves the close."""

    def new_close(self, closes_at, bid_at):
        return closes_at


class AntiSnipe(ExtensionPolicy):
    def __init__(self, window):
        self.window = window

    def new_close(self, closes_at, bid_at):
        return max(closes_at, bid_at + self.window) if bid_at >= closes_at - self.window else closes_at


class Auction:
    def __init__(self, id_, seller, item, start, step, reserve, opens_at, closes_at):
        self.leader = None
        self.closed = False
        self.bids = []
        self.id = id_
        self.seller = seller
        self.item = item
        self.start = start
        self.step = step
        self.reserve = reserve
        self.opens_at = opens_at
        self.closes_at = closes_at
        self.price = start
        self.policy: ExtensionPolicy | None = None  # the auction's own closing rule (charity: hard close)

    def minimum_next(self):
        return self.start if self.leader is None else self.price + self.step

    def place(self, bid):
        """Applies a valid bid from someone who is not the current leader. Returns the message and who was outbid."""
        self.bids.append(bid)
        lead = self.leader
        if lead is None:
            self.leader = bid
            return Placed(f"{bid.bidder} leads at {self.price}", None)
        if bid.beats(lead):
            self.leader = bid
            self.price = min(bid.max, lead.max + self.step)
            return Placed(f"{bid.bidder} leads at {self.price}", lead.bidder)
        # The leader's proxy answers automatically, one step above the challenger, capped at the leader's max.
        # Ties go to the earlier bid.
        self.price = min(lead.max, bid.max + self.step)
        return Placed(f"{lead.bidder} still leads at {self.price} ({bid.bidder} outbid by proxy)", None)

    def raise_max(self, bid):
        self.bids.append(bid)
        self.leader = bid
        return f"{bid.bidder} raised own max; price stays {self.price}"

    def close(self):
        self.closed = True
        if self.leader is None:
            return f"{self.id} unsold (no bids)"
        if self.price < self.reserve:
            return f"{self.id} unsold (reserve {self.reserve} not met at {self.price})"
        return f"{self.id} sold to {self.leader.bidder} for {self.price}"


class AuctionHouse:
    def __init__(self, listeners, extension):
        self.auctions = []
        self.clock = 0
        self.listeners = listeners
        self.extension = extension

    def list(self, a):
        if any(x.id == a.id for x in self.auctions):
            raise ValueError(f"Duplicate auction {a.id}")
        for n in (a.start, a.step, a.reserve, a.opens_at, a.closes_at):
            if not is_int(n) or n < 0:
                raise ValueError("Prices and times must be whole numbers of at least 0")
        if a.start < 1 or a.step < 1:
            raise ValueError("Start price and step must be at least 1")
        if a.closes_at <= a.opens_at:
            raise ValueError("An auction must close after it opens")
        self.auctions.append(a)
        reserve = ", reserve set" if a.reserve > 0 else ""
        return (f"{a.id}: {a.item} by {a.seller}, from {a.start} (step {a.step}), "
                f"open {a.opens_at}–{a.closes_at}{reserve}{', hard close' if a.policy is not None else ''}")

    def bid(self, id_, bidder, max_, at):
        self.advance(at)
        if not is_int(max_) or max_ < 1:
            raise ValueError("A bid must be a positive whole number")
        a = self.find(id_)
        if a.closed or at >= a.closes_at:
            return f"refused: {id_} is closed"
        if at < a.opens_at:
            return f"refused: {id_} opens at {a.opens_at}"
        if bidder == a.seller:
            return "refused: sellers cannot bid on their own auction"
        if a.leader is not None and a.leader.bidder == bidder:
            if max_ <= a.leader.max:
                return f"refused: {bidder} already leads with a higher max"
            text = a.raise_max(Bid(bidder, max_, at))
        else:
            if max_ < a.minimum_next():
                return f"refused: bid must be at least {a.minimum_next()}"
            placed = a.place(Bid(bidder, max_, at))
            text = placed.text
            if placed.outbid is not None:
                loser = placed.outbid
                text = " | ".join([text, *[l.on_outbid(id_, loser) for l in self.listeners]])
        close = (a.policy or self.extension).new_close(a.closes_at, at)
        if close != a.closes_at:
            a.closes_at = close
            text += f" | closes at {close} (extended)"
        return f"{id_}: {text}"

    def tick(self, at):
        self.advance(at)
        due = [a for a in self.auctions if not a.closed and a.closes_at <= at]
        return "no auctions closed" if not due else " | ".join(a.close() for a in due)

    def advance(self, at):
        if not is_int(at) or at < self.clock:
            raise ValueError("Time must not go backwards")
        self.clock = at

    def find(self, id_):
        a = next((x for x in self.auctions if x.id == id_), None)
        if a is None:
            raise ValueError(f"Unknown auction {id_}")
        return a


def simulate(ops):
    house = AuctionHouse([OutbidNotifier()], AntiSnipe(5))
    out = []
    for o in ops:
        op = o.get("op")
        if op == "list":
            a = Auction(o.get("id"), o.get("seller"), o.get("item"), o.get("start"), o.get("step"),
                        o.get("reserve"), o.get("opensAt"), o.get("closesAt"))
            if o.get("charity") is True:
                a.policy = NoExtension()
                house.extension = a.policy
            out.append(house.list(a))
        elif op == "bid":
            out.append(house.bid(o.get("auction"), o.get("bidder"), o.get("max"), o.get("at")))
        elif op == "tick":
            out.append(house.tick(o.get("at")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
