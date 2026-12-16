// Planted bug: listing a charity auction switches the whole house to hard close, so ordinary auctions lose anti-sniping too.
// Online Auction (lld-25), v2: requirement change "Hard close for charity auctions."
// A NoExtension policy is attached to charity listings; the house asks the auction's own policy first.

/** A proxy bid: the most this bidder is willing to pay. The visible price is computed, never the max itself. */
class Bid {
  constructor(bidder, max, at) {
    this.bidder = bidder;
    this.max = max;
    this.at = at;
  }
  beats(other) {
    return this.max > other.max;
  }
}

class OutbidNotifier {
  onOutbid(auctionId, bidder) {
    return `notify ${bidder}: outbid on ${auctionId}`;
  }
}

class AntiSnipe {
  constructor(window) {
    this.window = window;
  }
  newClose(closesAt, bidAt) {
    return bidAt >= closesAt - this.window ? Math.max(closesAt, bidAt + this.window) : closesAt;
  }
}

/** Charity auctions close exactly on time: a late bid never moves the close. */
class NoExtension {
  newClose(closesAt) {
    return closesAt;
  }
}

class Auction {
  constructor(id, seller, item, start, step, reserve, opensAt, closesAt) {
    this.leader = null;
    this.closed = false;
    this.bids = [];
    this.id = id;
    this.seller = seller;
    this.item = item;
    this.start = start;
    this.step = step;
    this.reserve = reserve;
    this.opensAt = opensAt;
    this.closesAt = closesAt;
    this.price = start;
  }
  minimumNext() {
    return this.leader === null ? this.start : this.price + this.step;
  }
  /** Applies a valid bid from someone who is not the current leader. Returns the message and who was outbid. */
  place(bid) {
    this.bids.push(bid);
    const lead = this.leader;
    if (lead === null) {
      this.leader = bid;
      return { text: `${bid.bidder} leads at ${this.price}`, outbid: null };
    }
    if (bid.beats(lead)) {
      this.leader = bid;
      this.price = Math.min(bid.max, lead.max + this.step);
      return { text: `${bid.bidder} leads at ${this.price}`, outbid: lead.bidder };
    }
    // The leader's proxy answers automatically, one step above the challenger, capped at the leader's max. Ties go to the earlier bid.
    this.price = Math.min(lead.max, bid.max + this.step);
    return { text: `${lead.bidder} still leads at ${this.price} (${bid.bidder} outbid by proxy)`, outbid: null };
  }
  raise(bid) {
    this.bids.push(bid);
    this.leader = bid;
    return `${bid.bidder} raised own max; price stays ${this.price}`;
  }
  close() {
    this.closed = true;
    if (this.leader === null) return `${this.id} unsold (no bids)`;
    if (this.price < this.reserve) return `${this.id} unsold (reserve ${this.reserve} not met at ${this.price})`;
    return `${this.id} sold to ${this.leader.bidder} for ${this.price}`;
  }
}

class AuctionHouse {
  constructor(listeners, extension) {
    this.auctions = [];
    this.clock = 0;
    this.listeners = listeners;
    this.extension = extension;
  }
  list(a) {
    if (this.auctions.some((x) => x.id === a.id)) throw new Error(`Duplicate auction ${a.id}`);
    for (const n of [a.start, a.step, a.reserve, a.opensAt, a.closesAt]) if (!Number.isInteger(n) || n < 0) throw new Error('Prices and times must be whole numbers of at least 0');
    if (a.start < 1 || a.step < 1) throw new Error('Start price and step must be at least 1');
    if (a.closesAt <= a.opensAt) throw new Error('An auction must close after it opens');
    this.auctions.push(a);
    return `${a.id}: ${a.item} by ${a.seller}, from ${a.start} (step ${a.step}), open ${a.opensAt}–${a.closesAt}${a.reserve > 0 ? ', reserve set' : ''}${a.policy !== undefined ? ', hard close' : ''}`;
  }
  bid(id, bidder, max, at) {
    this.advance(at);
    if (!Number.isInteger(max) || max < 1) throw new Error('A bid must be a positive whole number');
    const a = this.find(id);
    if (a.closed || at >= a.closesAt) return `refused: ${id} is closed`;
    if (at < a.opensAt) return `refused: ${id} opens at ${a.opensAt}`;
    if (bidder === a.seller) return 'refused: sellers cannot bid on their own auction';
    let text;
    if (a.leader?.bidder === bidder) {
      if (max <= a.leader.max) return `refused: ${bidder} already leads with a higher max`;
      text = a.raise(new Bid(bidder, max, at));
    } else {
      if (max < a.minimumNext()) return `refused: bid must be at least ${a.minimumNext()}`;
      const placed = a.place(new Bid(bidder, max, at));
      text = placed.text;
      if (placed.outbid !== null) {
        const loser = placed.outbid;
        text = [text, ...this.listeners.map((l) => l.onOutbid(id, loser))].join(' | ');
      }
    }
    const close = (a.policy ?? this.extension).newClose(a.closesAt, at);
    if (close !== a.closesAt) {
      a.closesAt = close;
      text += ` | closes at ${close} (extended)`;
    }
    return `${id}: ${text}`;
  }
  tick(at) {
    this.advance(at);
    const due = this.auctions.filter((a) => !a.closed && a.closesAt <= at);
    return due.length === 0 ? 'no auctions closed' : due.map((a) => a.close()).join(' | ');
  }
  advance(at) {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  find(id) {
    const a = this.auctions.find((x) => x.id === id);
    if (a === undefined) throw new Error(`Unknown auction ${id}`);
    return a;
  }
}

function simulate(ops) {
  const house = new AuctionHouse([new OutbidNotifier()], new AntiSnipe(5));
  return ops.map((o) => {
    switch (o.op) {
      case 'list': {
        const a = new Auction(o.id, o.seller, o.item, o.start, o.step, o.reserve, o.opensAt, o.closesAt);
        if (o.charity === true) { a.policy = new NoExtension(); house.extension = a.policy; }
        return house.list(a);
      }
      case 'bid': return house.bid(o.auction, o.bidder, o.max, o.at);
      case 'tick': return house.tick(o.at);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
