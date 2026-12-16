import { lldCredit, t, type LldProblem } from '../types.js';

export type AuctionOp =
  | { readonly op: 'list'; readonly id: string; readonly seller: string; readonly item: string; readonly start: number; readonly step: number; readonly reserve: number; readonly opensAt: number; readonly closesAt: number }
  | { readonly op: 'bid'; readonly auction: string; readonly bidder: string; readonly max: number; readonly at: number }
  | { readonly op: 'tick'; readonly at: number };

/** A proxy bid: the most this bidder is willing to pay. The visible price is computed, never the max itself. */
class Bid {
  constructor(readonly bidder: string, readonly max: number, readonly at: number) {}
  beats(other: Bid): boolean {
    return this.max > other.max;
  }
}

/** Observer: hears when a leading bidder is overtaken. */
interface AuctionListener {
  onOutbid(auctionId: string, bidder: string): string;
}

class OutbidNotifier implements AuctionListener {
  onOutbid(auctionId: string, bidder: string): string {
    return `notify ${bidder}: outbid on ${auctionId}`;
  }
}

/** Decides whether a late bid pushes the closing time back. */
interface ExtensionPolicy {
  newClose(closesAt: number, bidAt: number): number;
}

class AntiSnipe implements ExtensionPolicy {
  constructor(private readonly window: number) {}
  newClose(closesAt: number, bidAt: number): number {
    return bidAt >= closesAt - this.window ? Math.max(closesAt, bidAt + this.window) : closesAt;
  }
}

class Auction {
  leader: Bid | null = null;
  price: number;
  closed = false;
  readonly bids: Bid[] = [];
  constructor(
    readonly id: string,
    readonly seller: string,
    readonly item: string,
    readonly start: number,
    readonly step: number,
    readonly reserve: number,
    readonly opensAt: number,
    public closesAt: number,
  ) {
    this.price = start;
  }

  minimumNext(): number {
    return this.leader === null ? this.start : this.price + this.step;
  }

  /** Applies a valid bid from someone who is not the current leader. Returns the message and who was outbid. */
  place(bid: Bid): { readonly text: string; readonly outbid: string | null } {
    this.bids.push(bid);
    const lead = this.leader;
    if (lead === null) {
      this.leader = bid;
      return { text: `${bid.bidder} leads at ${String(this.price)}`, outbid: null };
    }
    if (bid.beats(lead)) {
      this.leader = bid;
      this.price = Math.min(bid.max, lead.max + this.step);
      return { text: `${bid.bidder} leads at ${String(this.price)}`, outbid: lead.bidder };
    }
    // The leader's proxy answers automatically, one step above the challenger, capped at the leader's max. Ties go to the earlier bid.
    this.price = Math.min(lead.max, bid.max + this.step);
    return { text: `${lead.bidder} still leads at ${String(this.price)} (${bid.bidder} outbid by proxy)`, outbid: null };
  }

  raise(bid: Bid): string {
    this.bids.push(bid);
    this.leader = bid;
    return `${bid.bidder} raised own max; price stays ${String(this.price)}`;
  }

  close(): string {
    this.closed = true;
    if (this.leader === null) return `${this.id} unsold (no bids)`;
    if (this.price < this.reserve) return `${this.id} unsold (reserve ${String(this.reserve)} not met at ${String(this.price)})`;
    return `${this.id} sold to ${this.leader.bidder} for ${String(this.price)}`;
  }
}

class AuctionHouse {
  private readonly auctions: Auction[] = [];
  private clock = 0;
  constructor(private readonly listeners: ReadonlyArray<AuctionListener>, private readonly extension: ExtensionPolicy) {}

  list(a: Auction): string {
    if (this.auctions.some((x) => x.id === a.id)) throw new Error(`Duplicate auction ${a.id}`);
    for (const n of [a.start, a.step, a.reserve, a.opensAt, a.closesAt]) if (!Number.isInteger(n) || n < 0) throw new Error('Prices and times must be whole numbers of at least 0');
    if (a.start < 1 || a.step < 1) throw new Error('Start price and step must be at least 1');
    if (a.closesAt <= a.opensAt) throw new Error('An auction must close after it opens');
    this.auctions.push(a);
    return `${a.id}: ${a.item} by ${a.seller}, from ${String(a.start)} (step ${String(a.step)}), open ${String(a.opensAt)}–${String(a.closesAt)}${a.reserve > 0 ? ', reserve set' : ''}`;
  }

  bid(id: string, bidder: string, max: number, at: number): string {
    this.advance(at);
    if (!Number.isInteger(max) || max < 1) throw new Error('A bid must be a positive whole number');
    const a = this.find(id);
    if (a.closed || at >= a.closesAt) return `refused: ${id} is closed`;
    if (at < a.opensAt) return `refused: ${id} opens at ${String(a.opensAt)}`;
    if (bidder === a.seller) return 'refused: sellers cannot bid on their own auction';
    let text: string;
    if (a.leader?.bidder === bidder) {
      if (max <= a.leader.max) return `refused: ${bidder} already leads with a higher max`;
      text = a.raise(new Bid(bidder, max, at));
    } else {
      if (max < a.minimumNext()) return `refused: bid must be at least ${String(a.minimumNext())}`;
      const placed = a.place(new Bid(bidder, max, at));
      text = placed.text;
      if (placed.outbid !== null) {
        const loser = placed.outbid;
        text = [text, ...this.listeners.map((l) => l.onOutbid(id, loser))].join(' | ');
      }
    }
    const close = this.extension.newClose(a.closesAt, at);
    if (close !== a.closesAt) {
      a.closesAt = close;
      text += ` | closes at ${String(close)} (extended)`;
    }
    return `${id}: ${text}`;
  }

  tick(at: number): string {
    this.advance(at);
    const due = this.auctions.filter((a) => !a.closed && a.closesAt <= at);
    return due.length === 0 ? 'no auctions closed' : due.map((a) => a.close()).join(' | ');
  }

  private advance(at: number): void {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  private find(id: string): Auction {
    const a = this.auctions.find((x) => x.id === id);
    if (a === undefined) throw new Error(`Unknown auction ${id}`);
    return a;
  }
}

function simulate(ops: ReadonlyArray<AuctionOp>): string[] {
  const house = new AuctionHouse([new OutbidNotifier()], new AntiSnipe(5));
  return ops.map((o) => {
    switch (o.op) {
      case 'list':
        return house.list(new Auction(o.id, o.seller, o.item, o.start, o.step, o.reserve, o.opensAt, o.closesAt));
      case 'bid':
        return house.bid(o.auction, o.bidder, o.max, o.at);
      case 'tick':
        return house.tick(o.at);
    }
  });
}

const source = { number: 25, title: 'Online Auction', level: 'Advanced', origin: 'owner-brief' } as const;
const list = (id: string, item: string, start: number, step: number, reserve: number, opensAt: number, closesAt: number): AuctionOp => ({ op: 'list', id, seller: 'sel', item, start, step, reserve, opensAt, closesAt });
const bid = (auction: string, bidder: string, max: number, at: number): AuctionOp => ({ op: 'bid', auction, bidder, max, at });
const tick = (at: number): AuctionOp => ({ op: 'tick', at });

export const l25: LldProblem<ReadonlyArray<AuctionOp>, string[]> = {
  id: 'lld-25',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — online auction system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/online-auction-system.md' },
    { label: 'techinterview.org — LLD online auction system', url: 'https://techinterview.org/lld-online-auction-system/' },
    { label: 'cses-analyses LLD notes — online auction system', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/online-auction-system' },
  ]),
  statement:
    'Design an online auction: sellers list items with a starting price, a bid step, a hidden reserve and an open/close time. Bidders enter a maximum and the system bids for them (proxy bidding), so the visible price only rises as far as competition forces it. Late bids extend the closing time (anti-sniping), outbid bidders are notified, and at close the item is sold to the leader if the reserve is met.',
  functional: [
    'List an auction with start price, step, hidden reserve and open/close times.',
    'Accept proxy bids; compute the visible price from the top two maxima.',
    'Let the leader raise their own max without raising the price.',
    'Notify a bidder who loses the lead.',
    'Extend the close when a bid lands in the last 5 time units.',
    'Close auctions on time: sold, reserve not met, or no bids.',
  ],
  nonFunctional: ['Deterministic: time is passed in and must not go backwards.', 'A leader’s maximum is never revealed.', 'Notification and extension rules are replaceable.'],
  clarifying: [
    { question: 'Two equal maxima?', assumption: 'The earlier bid keeps the lead; the price becomes that maximum.' },
    { question: 'Is the reserve shown?', assumption: 'Only that one exists, not its amount.' },
    { question: 'Can a seller bid?', assumption: 'No (shill bidding).' },
    { question: 'Who closes auctions?', assumption: 'A tick at a given time; bids at or after the close time are refused.' },
  ],
  entities: [
    { name: 'AuctionHouse', responsibility: 'Facade: listing, bidding, the clock and closing.' },
    { name: 'Auction', responsibility: 'Price, leader, bids, times; proxy-bid arithmetic and closing result.' },
    { name: 'Bid', responsibility: 'A bidder’s maximum and when it was placed.' },
    { name: 'AuctionListener', responsibility: 'Reacts to a bidder losing the lead.' },
    { name: 'OutbidNotifier', responsibility: 'Produces the outbid notice.' },
    { name: 'ExtensionPolicy', responsibility: 'Decides the new close time after a bid.' },
    { name: 'AntiSnipe', responsibility: 'Extends the close when a bid arrives in the final window.' },
  ],
  relationships: [
    { from: 'AuctionHouse', to: 'Auction', kind: 'composition', multiplicity: '1 → 0..*', why: 'The house runs every auction.' },
    { from: 'Auction', to: 'Bid', kind: 'composition', multiplicity: '1 → 0..*', why: 'Bid history; the leader is one of them.' },
    { from: 'AuctionHouse', to: 'AuctionListener', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Told when someone is outbid.' },
    { from: 'AuctionHouse', to: 'ExtensionPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Applied after every accepted bid.' },
    { from: 'OutbidNotifier', to: 'AuctionListener', kind: 'realization', multiplicity: '', why: 'One reaction to an outbid.' },
    { from: 'AntiSnipe', to: 'ExtensionPolicy', kind: 'realization', multiplicity: '', why: 'One closing-time rule.' },
  ],
  model: {
    types: [
      t('house', 'AuctionHouse', 'class', ['list:auctions', 'bid:auctions', 'tick:auctions', '-advance:auctions'], [['auctions', 'auc'], ['listeners', 'lis'], ['extension', 'ext']]),
      t('auc', 'Auction', 'class', ['place:bidding', 'raise:bidding', 'minimumNext:bidding', 'close:bidding'], [['leader', 'bid'], ['bids', 'bid']]),
      t('bid', 'Bid', 'class', ['beats:comparison']),
      t('lis', 'AuctionListener', 'interface', ['onOutbid:notification']),
      t('out', 'OutbidNotifier', 'class', ['onOutbid:notification'], [], ['lis']),
      t('ext', 'ExtensionPolicy', 'interface', ['newClose:timing']),
      t('snipe', 'AntiSnipe', 'class', ['newClose:timing'], [], ['ext']),
    ],
  },
  patterns: [
    { name: 'Observer', where: 'AuctionListener / OutbidNotifier', why: 'Email, push and in-app notices can be added without touching bidding.' },
    { name: 'Strategy', where: 'ExtensionPolicy / AntiSnipe', why: 'Marketplaces differ (hard close, soft close, fixed extensions); the bidding code stays the same.' },
    { name: 'Facade', where: 'AuctionHouse', why: 'Clients see list, bid and tick; the clock and rules stay inside.' },
  ],
  simulate,
  code: [
    { src: 'return bidAt >= closesAt - this.window ? Math.max(closesAt, bidAt + this.window) : closesAt;', what: 'Soft close.', why: 'A last-second bid would leave no time to answer.', how: 'Close moves to bid time + window.' },
    { src: 'return this.leader === null ? this.start : this.price + this.step;', what: 'The smallest acceptable bid.', why: 'The first bid must meet the start; later ones beat the price by a step.', how: 'Computed from the visible price, not the hidden max.' },
    { src: 'this.price = Math.min(bid.max, lead.max + this.step);', what: 'A new leader pays one step over the old maximum, at most their own max.', why: 'Second-price logic: you pay just enough to win.', how: 'The old leader is reported as outbid.' },
    { src: '// The leader\'s proxy answers automatically, one step above the challenger, capped at the leader\'s max. Ties go to the earlier bid.', what: 'Proxy defence.', why: 'Bidders need not watch the auction.', how: 'The challenger loses immediately and sees the new price.' },
    { src: "if (bidder === a.seller) return 'refused: sellers cannot bid on their own auction';", what: 'No shill bids.', why: 'A seller bidding inflates the price dishonestly.', how: 'Checked before price rules.' },
    { src: 'if (max <= a.leader.max) return `refused: ${bidder} already leads with a higher max`;', what: 'A leader may only raise their own max.', why: 'Lowering would be a retraction.', how: 'Raising keeps the price unchanged.' },
  ],
  sample: [list('A1', 'lamp', 100, 10, 0, 0, 60), bid('A1', 'ana', 200, 5), bid('A1', 'bo', 150, 10)],
  cases: [
    {
      name: 'proxy bidding, outbid notice, anti-sniping, sale',
      kind: 'example',
      input: [list('A1', 'lamp', 100, 10, 150, 0, 60), bid('A1', 'ana', 200, 5), bid('A1', 'bo', 150, 10), bid('A1', 'cy', 300, 20), bid('A1', 'ana', 300, 58), tick(62), tick(63)],
      expected: [
        'A1: lamp by sel, from 100 (step 10), open 0–60, reserve set',
        'A1: ana leads at 100',
        'A1: ana still leads at 160 (bo outbid by proxy)',
        'A1: cy leads at 210 | notify ana: outbid on A1',
        'A1: cy still leads at 300 (ana outbid by proxy) | closes at 63 (extended)',
        'no auctions closed',
        'A1 sold to cy for 300',
      ],
      why: 'bo’s 150 forces ana’s proxy to 160; cy’s 300 beats 200, paying 210; ana’s equal 300 loses the tie; the bid at 58 pushes the close to 63.',
    },
    {
      name: 'raising your own max, reserve not met, no bids',
      kind: 'edge',
      input: [list('A2', 'vase', 50, 5, 100, 0, 30), list('A3', 'clock', 20, 5, 0, 0, 30), bid('A2', 'ana', 70, 1), bid('A2', 'ana', 90, 2), bid('A2', 'bo', 80, 3), tick(30)],
      expected: [
        'A2: vase by sel, from 50 (step 5), open 0–30, reserve set',
        'A3: clock by sel, from 20 (step 5), open 0–30',
        'A2: ana leads at 50',
        'A2: ana raised own max; price stays 50',
        'A2: ana still leads at 85 (bo outbid by proxy)',
        'A2 unsold (reserve 100 not met at 85) | A3 unsold (no bids)',
      ],
      why: 'Raising one’s own max does not bid against oneself; 85 is below the hidden reserve.',
    },
    {
      name: 'not open, seller, below step, lowering, closed',
      kind: 'failure',
      input: [list('A4', 'bike', 100, 10, 0, 10, 20), bid('A4', 'ana', 200, 5), bid('A4', 'sel', 200, 10), bid('A4', 'ana', 100, 11), bid('A4', 'bo', 105, 12), bid('A4', 'ana', 90, 13), tick(20), bid('A4', 'bo', 500, 21)],
      expected: [
        'A4: bike by sel, from 100 (step 10), open 10–20',
        'refused: A4 opens at 10',
        'refused: sellers cannot bid on their own auction',
        'A4: ana leads at 100',
        'refused: bid must be at least 110',
        'refused: ana already leads with a higher max',
        'A4 sold to ana for 100',
        'refused: A4 is closed',
      ],
      why: 'Every refusal leaves the auction unchanged; with no reserve, one bid sells at the start price.',
    },
  ],
  invalid: [
    { name: 'time goes backwards', input: [list('A1', 'x', 10, 1, 0, 0, 50), bid('A1', 'ana', 20, 10), bid('A1', 'bo', 30, 5)], error: 'Time must not go backwards', why: 'The clock is shared.' },
    { name: 'closes before it opens', input: [list('A1', 'x', 10, 1, 0, 20, 20)], error: 'close after it opens', why: 'Zero-length auction.' },
    { name: 'unknown auction', input: [bid('A9', 'ana', 20, 1)], error: 'Unknown auction', why: 'Nothing listed under that id.' },
  ],
  edgeCases: ['Equal maxima (earlier bid wins at that price).', 'A bid exactly at close time (refused).', 'Repeated extensions by a bidding war at the end.', 'A challenger whose max is between the price and the leader’s max.'],
  extensions: ['Buy-it-now price that ends the auction at once.', 'Concurrent bids: per-auction lock or compare-and-set on the version.', 'Dutch (descending) auctions as another auction type.', 'Payment and escrow after the sale.'],
  alternatives: [
    { name: 'Open ascending bids only (no proxy)', tradeoff: 'Simpler, but rewards sniping and forces bidders to watch.' },
    { name: 'Sealed-bid second price', tradeoff: 'No live price; fair, but little engagement.' },
  ],
  tradeoffs: [
    { decision: 'Close', chose: 'Soft close with a 5-unit window', gaveUp: 'A predictable fixed end time.' },
    { decision: 'Reserve', chose: 'Hidden', gaveUp: 'Bidders knowing how high they must go.' },
  ],
  hints: [
    'If bidders enter a maximum, what price should others see?',
    'Write the new price for three cases: first bid, challenger beats the leader’s max, challenger does not.',
    'An Auction holds the leading Bid and the visible price; the house applies anti-snipe and notifies listeners; closing compares price to the hidden reserve.',
  ],
  rubric: [
    { dimension: 'Bidding rules', weak: 'Highest number wins.', solid: 'Increments enforced.', strong: 'Proxy pricing with ties and self-raises.' },
    { dimension: 'Time', weak: 'Ignored.', solid: 'Open/close checked.', strong: 'Injected clock, soft close, ordered time.' },
    { dimension: 'Integrity', weak: 'Seller can bid.', solid: 'Seller blocked.', strong: 'Hidden max and reserve; no retractions.' },
    { dimension: 'Extensibility', weak: 'Hard-coded notifications.', solid: 'Some separation.', strong: 'Observer and strategy for notices and close rules.' },
  ],
  requirementChanges: [
    { change: 'Add a buy-now price.', impact: 'A bid can end the auction.', response: 'Auction gains buyNow; bid() closes when max ≥ buyNow and no bid has met the reserve yet.' },
    { change: 'Hard close for charity auctions.', impact: 'No extensions.', response: 'A NoExtension policy for those listings.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Step 10. Leader max 400, price 250. A challenger bids max 330. New price and leader?', options: ['340, same leader', '330, challenger', '400, same leader'], answer: 0, why: 'The proxy answers one step above 330, within its 400 max.' },
    { competency: 'transfer', prompt: 'Which other system you know also hides a maximum and reveals only a computed price?', answer: 'Ad auctions (second-price bidding), or limit orders matched at the resting price.', why: 'Same second-price idea.' },
  ],
};
