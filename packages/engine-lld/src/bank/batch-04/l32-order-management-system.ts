import { lldCredit, t, type LldProblem } from '../types.js';

type Lines = ReadonlyArray<readonly [string, number]>;

export type OrderOp =
  | { readonly op: 'stock'; readonly sku: string; readonly qty: number; readonly price: number }
  | { readonly op: 'place'; readonly order: string; readonly lines: Lines }
  | { readonly op: 'ship'; readonly order: string; readonly lines: Lines }
  | { readonly op: 'deliver'; readonly shipment: string; readonly day: number }
  | { readonly op: 'cancel'; readonly order: string; readonly sku?: string }
  | { readonly op: 'return'; readonly order: string; readonly sku: string; readonly qty: number; readonly day: number }
  | { readonly op: 'status'; readonly order: string };

class StockItem {
  reserved = 0;
  constructor(readonly sku: string, public onHand: number, readonly price: number) {}
  available(): number {
    return this.onHand - this.reserved;
  }
}

class Inventory {
  private readonly items = new Map<string, StockItem>();
  add(sku: string, qty: number, price: number): StockItem {
    if (this.items.has(sku)) throw new Error(`Duplicate SKU ${sku}`);
    const it = new StockItem(sku, qty, price);
    this.items.set(sku, it);
    return it;
  }
  get(sku: string): StockItem {
    const it = this.items.get(sku);
    if (it === undefined) throw new Error(`Unknown SKU ${sku}`);
    return it;
  }
}

class OrderLine {
  shipped = 0;
  cancelled = 0;
  delivered = 0;
  returned = 0;
  constructor(readonly item: StockItem, readonly ordered: number) {}
  /** Units still waiting to ship. */
  open(): number {
    return this.ordered - this.cancelled - this.shipped;
  }
}

/** Money for one order. Invariants: captured + released ≤ authorised; refunded ≤ captured. */
class PaymentRecord {
  captured = 0;
  released = 0;
  refunded = 0;
  constructor(readonly authorised: number) {}
  capture(amount: number): void {
    if (this.captured + this.released + amount > this.authorised) throw new Error('Capture exceeds authorisation');
    this.captured += amount;
  }
  release(amount: number): void {
    this.released += amount;
  }
  refund(amount: number): void {
    if (this.refunded + amount > this.captured) throw new Error('Refund exceeds capture');
    this.refunded += amount;
  }
}

class Shipment {
  deliveredDay: number | null = null;
  constructor(readonly id: string, readonly order: Order, readonly lines: ReadonlyArray<readonly [OrderLine, number]>) {}
  carries(line: OrderLine): boolean {
    return this.lines.some(([x]) => x === line);
  }
}

class Order {
  readonly shipments: Shipment[] = [];
  constructor(readonly id: string, readonly lines: ReadonlyArray<OrderLine>, readonly payment: PaymentRecord) {}
  line(sku: string): OrderLine {
    const l = this.lines.find((x) => x.item.sku === sku);
    if (l === undefined) throw new Error(`${sku} is not on ${this.id}`);
    return l;
  }
  /** The status is derived from line quantities, never stored, so it cannot disagree with them. */
  status(): string {
    const active = this.lines.reduce((s, l) => s + l.ordered - l.cancelled, 0);
    const shipped = this.lines.reduce((s, l) => s + l.shipped, 0);
    const delivered = this.lines.reduce((s, l) => s + l.delivered, 0);
    if (active === 0) return 'cancelled';
    if (shipped === 0) return 'placed';
    if (shipped < active) return 'partially shipped';
    if (delivered === shipped) return 'delivered';
    return delivered > 0 ? 'partially delivered' : 'shipped';
  }
}

/** Decides whether a return is still allowed. */
interface ReturnPolicy {
  closesOn(lastDelivery: number): number;
}

class WindowReturn implements ReturnPolicy {
  constructor(private readonly days: number) {}
  closesOn(lastDelivery: number): number {
    return lastDelivery + this.days;
  }
}

const list = (lines: ReadonlyArray<readonly [string, number]>): string => lines.map(([s, q]) => `${String(q)} ${s}`).join(', ');

class OrderService {
  readonly inventory = new Inventory();
  private readonly orders = new Map<string, Order>();
  private readonly shipments: Shipment[] = [];
  constructor(private readonly returns: ReturnPolicy) {}

  place(id: string, lines: Lines): string {
    if (this.orders.has(id)) throw new Error(`Duplicate order ${id}`);
    if (lines.length === 0) throw new Error('An order needs at least one line');
    for (const [sku, qty] of lines) {
      positive(qty);
      const it = this.inventory.get(sku);
      if (it.available() < qty) return `refused: only ${String(it.available())} ${sku} available`;
    }
    // All-or-nothing: reserve every line, then authorise the whole amount once.
    const orderLines = lines.map(([sku, qty]) => {
      const it = this.inventory.get(sku);
      it.reserved += qty;
      return new OrderLine(it, qty);
    });
    const total = orderLines.reduce((s, l) => s + l.ordered * l.item.price, 0);
    this.orders.set(id, new Order(id, orderLines, new PaymentRecord(total)));
    return `${id} placed: ${list(lines)}; ${String(total)} authorised`;
  }

  ship(id: string, lines: Lines): string {
    const o = this.order(id);
    for (const [sku, qty] of lines) {
      positive(qty);
      const l = o.line(sku);
      if (l.open() < qty) return `refused: ${id} has only ${String(l.open())} ${sku} left to ship`;
    }
    let amount = 0;
    const shipped = lines.map(([sku, qty]) => {
      const l = o.line(sku);
      l.shipped += qty;
      l.item.reserved -= qty;
      l.item.onHand -= qty;
      amount += qty * l.item.price;
      return [l, qty] as const;
    });
    // Capture only what actually ships: the customer pays for goods on their way.
    o.payment.capture(amount);
    const s = new Shipment(`S${String(this.shipments.length + 1)}`, o, shipped);
    this.shipments.push(s);
    o.shipments.push(s);
    return `${s.id} for ${id}: ${list(lines)}; captured ${String(amount)} | ${id} ${o.status()}`;
  }

  deliver(shipmentId: string, day: number): string {
    const s = this.shipments.find((x) => x.id === shipmentId);
    if (s === undefined) throw new Error(`Unknown shipment ${shipmentId}`);
    if (s.deliveredDay !== null) return `refused: ${shipmentId} already delivered`;
    s.deliveredDay = day;
    for (const [l, q] of s.lines) l.delivered += q;
    return `${shipmentId} delivered | ${s.order.id} ${s.order.status()}`;
  }

  cancel(id: string, sku: string | undefined): string {
    const o = this.order(id);
    const targets = (sku === undefined ? o.lines : [o.line(sku)]).filter((l) => l.open() > 0);
    if (targets.length === 0) return `refused: ${id} has nothing left to cancel`;
    let released = 0;
    const done = targets.map((l) => {
      const q = l.open();
      l.cancelled += q;
      l.item.reserved -= q;
      released += q * l.item.price;
      return [l.item.sku, q] as const;
    });
    o.payment.release(released);
    return `${id} cancelled ${list(done)}; ${String(released)} of authorisation released | ${id} ${o.status()}`;
  }

  returnItems(id: string, sku: string, qty: number, day: number): string {
    positive(qty);
    const o = this.order(id);
    const l = o.line(sku);
    if (l.delivered === 0) return `refused: ${sku} on ${id} is not delivered yet`;
    if (l.delivered - l.returned < qty) return `refused: only ${String(l.delivered - l.returned)} ${sku} returnable on ${id}`;
    const last = Math.max(...o.shipments.filter((s) => s.deliveredDay !== null && s.carries(l)).map((s) => s.deliveredDay ?? 0));
    const closes = this.returns.closesOn(last);
    if (day > closes) return `refused: return window for ${id} closed on day ${String(closes)}`;
    l.returned += qty;
    l.item.onHand += qty;
    o.payment.refund(qty * l.item.price);
    return `${id} returned ${String(qty)} ${sku}; refunded ${String(qty * l.item.price)}; ${sku} stock ${String(l.item.onHand)}`;
  }

  status(id: string): string {
    const o = this.order(id);
    const lines = o.lines.map((l) => `${l.item.sku} ${String(l.ordered)}/${String(l.shipped)}/${String(l.cancelled)}/${String(l.returned)}`).join(', ');
    const p = o.payment;
    return `${id} ${o.status()} — ${lines} (ordered/shipped/cancelled/returned); authorised ${String(p.authorised)}, captured ${String(p.captured)}, released ${String(p.released)}, refunded ${String(p.refunded)}`;
  }

  private order(id: string): Order {
    const o = this.orders.get(id);
    if (o === undefined) throw new Error(`Unknown order ${id}`);
    return o;
  }
}

function positive(qty: number): void {
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
}

function simulate(ops: ReadonlyArray<OrderOp>): string[] {
  const svc = new OrderService(new WindowReturn(7));
  return ops.map((o) => {
    switch (o.op) {
      case 'stock': {
        const it = svc.inventory.add(o.sku, o.qty, o.price);
        return `${it.sku}: ${String(it.onHand)} in stock at ${String(it.price)}`;
      }
      case 'place':
        return svc.place(o.order, o.lines);
      case 'ship':
        return svc.ship(o.order, o.lines);
      case 'deliver':
        return svc.deliver(o.shipment, o.day);
      case 'cancel':
        return svc.cancel(o.order, o.sku);
      case 'return':
        return svc.returnItems(o.order, o.sku, o.qty, o.day);
      case 'status':
        return svc.status(o.order);
    }
  });
}

const source = { number: 32, title: 'Order Management System', level: 'Advanced', origin: 'owner-brief' } as const;
const stock = (sku: string, qty: number, price: number): OrderOp => ({ op: 'stock', sku, qty, price });
const place = (order: string, lines: Lines): OrderOp => ({ op: 'place', order, lines });
const ship = (order: string, lines: Lines): OrderOp => ({ op: 'ship', order, lines });
const deliver = (shipment: string, day: number): OrderOp => ({ op: 'deliver', shipment, day });

export const l32: LldProblem<ReadonlyArray<OrderOp>, string[]> = {
  id: 'lld-32',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD e-commerce order management', url: 'https://www.techinterview.org/post/3233464646/lld-ecommerce-order-management/' },
    { label: 'low-level-design-primer — questions list (order management prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
  ]),
  statement:
    'Design the order management core of a shop: placing an order reserves stock for every line and authorises the total; orders ship in several shipments, each capturing payment for what it carries; unshipped lines can be cancelled (releasing stock and the unused authorisation); shipments are delivered, and delivered items can be returned within 7 days of the last delivery that carried that item (not the order’s last delivery) for a refund. The order’s status is derived from its lines.',
  functional: [
    'Place an order all-or-nothing: reserve stock, authorise the total.',
    'Ship any subset of open quantities; capture payment per shipment.',
    'Cancel open quantities of one line or all lines.',
    'Deliver shipments; return delivered units within the window.',
    'Report status and money per order.',
  ],
  nonFunctional: ['Money invariants hold: captured + released ≤ authorised, refunded ≤ captured.', 'Status can never disagree with line quantities.', 'Return rules are replaceable.'],
  clarifying: [
    { question: 'When is the card charged?', assumption: 'Authorised at placement, captured per shipment.' },
    { question: 'Can a shipped unit be cancelled?', assumption: 'No; only returned after delivery.' },
    { question: 'Return window per shipment or per order?', assumption: 'From the last delivery that contained the item.' },
    { question: 'Do returns change the order status?', assumption: 'No; they show in the line counts and refunds.' },
  ],
  entities: [
    { name: 'OrderService', responsibility: 'Facade: place, ship, deliver, cancel, return, status.' },
    { name: 'Order', responsibility: 'Lines, shipments, payment; derives status.' },
    { name: 'OrderLine', responsibility: 'Ordered, shipped, cancelled, delivered, returned counts.' },
    { name: 'Shipment', responsibility: 'Units shipped together and when they were delivered.' },
    { name: 'PaymentRecord', responsibility: 'Authorised, captured, released, refunded with invariants.' },
    { name: 'Inventory', responsibility: 'Stock items by SKU.' },
    { name: 'StockItem', responsibility: 'On hand, reserved, price.' },
    { name: 'ReturnPolicy', responsibility: 'When returns close.' },
    { name: 'WindowReturn', responsibility: 'N days after the last delivery that carried the item.' },
  ],
  relationships: [
    { from: 'OrderService', to: 'Order', kind: 'composition', multiplicity: '1 → 0..*', why: 'All orders.' },
    { from: 'OrderService', to: 'Inventory', kind: 'composition', multiplicity: '1 → 1', why: 'Stock to reserve from.' },
    { from: 'Inventory', to: 'StockItem', kind: 'composition', multiplicity: '1 → 0..*', why: 'One stock item per SKU.' },
    { from: 'Order', to: 'OrderLine', kind: 'composition', multiplicity: '1 → 1..*', why: 'What was ordered.' },
    { from: 'Order', to: 'Shipment', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Partial fulfilment.' },
    { from: 'Order', to: 'PaymentRecord', kind: 'composition', multiplicity: '1 → 1', why: 'The order’s money.' },
    { from: 'OrderLine', to: 'StockItem', kind: 'association', multiplicity: '0..* → 1', why: 'The product and its price.' },
    { from: 'Shipment', to: 'OrderLine', kind: 'association', multiplicity: '1 → 1..*', why: 'Units carried.' },
    { from: 'OrderService', to: 'ReturnPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Return window.' },
    { from: 'WindowReturn', to: 'ReturnPolicy', kind: 'realization', multiplicity: '', why: 'One return rule.' },
  ],
  model: {
    types: [
      t('svc', 'OrderService', 'class', ['place:orders', 'ship:orders', 'deliver:orders', 'cancel:orders', 'returnItems:orders', 'status:orders'], [['orders', 'order'], ['inventory', 'inv'], ['returns', 'ret']]),
      t('order', 'Order', 'class', ['line:lifecycle', 'status:lifecycle'], [['lines', 'line'], ['shipments', 'ship'], ['payment', 'pay']]),
      t('line', 'OrderLine', 'class', ['open:quantities'], [['item', 'item']]),
      t('ship', 'Shipment', 'class', ['carries:fulfilment'], [['lines', 'line'], ['order', null]]),
      t('pay', 'PaymentRecord', 'class', ['capture:money', 'release:money', 'refund:money']),
      t('inv', 'Inventory', 'class', ['add:stock', 'get:stock'], [['items', 'item']]),
      t('item', 'StockItem', 'class', ['available:stock']),
      t('ret', 'ReturnPolicy', 'interface', ['closesOn:returns']),
      t('win', 'WindowReturn', 'class', ['closesOn:returns'], [], ['ret']),
    ],
  },
  patterns: [
    { name: 'Derived state', where: 'Order.status()', why: 'With partial shipments and cancellations a stored status easily drifts from the quantities; deriving it removes that bug class.' },
    { name: 'Invariant-guarding value object', where: 'PaymentRecord', why: 'Money rules are enforced in one place; every caller is protected.' },
    { name: 'Strategy', where: 'ReturnPolicy', why: 'Return windows differ by category or seller.' },
  ],
  simulate,
  code: [
    { src: 'if (this.captured + this.released + amount > this.authorised) throw new Error(\'Capture exceeds authorisation\');', what: 'Money invariant.', why: 'A bug elsewhere must not overcharge.', how: 'Thrown as an internal error, not a business refusal.' },
    { src: '/** The status is derived from line quantities, never stored, so it cannot disagree with them. */', what: 'Derived status.', why: 'Partial shipments make stored states error-prone.', how: 'Computed from active, shipped and delivered totals.' },
    { src: '// All-or-nothing: reserve every line, then authorise the whole amount once.', what: 'Placement is atomic.', why: 'Half-reserved orders confuse everyone.', how: 'All lines checked before any is reserved.' },
    { src: '// Capture only what actually ships: the customer pays for goods on their way.', what: 'Capture per shipment.', why: 'Common card-network rule and fair to customers.', how: 'Cancelled units release the rest.' },
    { src: 'if (day > closes) return `refused: return window for ${id} closed on day ${String(closes)}`;', what: 'Return window.', why: 'Returns must end eventually.', how: 'From the latest delivery containing the item.' },
  ],
  sample: [stock('pen', 10, 50), place('O1', [['pen', 2]]), ship('O1', [['pen', 2]])],
  cases: [
    {
      name: 'two shipments, deliveries, a return',
      kind: 'example',
      input: [stock('pen', 10, 50), stock('ink', 5, 150), place('O1', [['pen', 2], ['ink', 1]]), ship('O1', [['pen', 2]]), ship('O1', [['ink', 1]]), deliver('S1', 3), deliver('S2', 4), { op: 'return', order: 'O1', sku: 'pen', qty: 1, day: 8 }, { op: 'status', order: 'O1' }],
      expected: [
        'pen: 10 in stock at 50',
        'ink: 5 in stock at 150',
        'O1 placed: 2 pen, 1 ink; 250 authorised',
        'S1 for O1: 2 pen; captured 100 | O1 partially shipped',
        'S2 for O1: 1 ink; captured 150 | O1 shipped',
        'S1 delivered | O1 partially delivered',
        'S2 delivered | O1 delivered',
        'O1 returned 1 pen; refunded 50; pen stock 9',
        'O1 delivered — pen 2/2/0/1, ink 1/1/0/0 (ordered/shipped/cancelled/returned); authorised 250, captured 250, released 0, refunded 50',
      ],
      why: 'Each shipment captures its own value; the pen was delivered on day 3, so day 8 is inside the 7-day window.',
    },
    {
      name: 'partial cancellation frees stock for another order',
      kind: 'edge',
      input: [stock('pen', 3, 50), stock('ink', 2, 150), place('O1', [['pen', 2], ['ink', 2]]), ship('O1', [['pen', 1]]), { op: 'cancel', order: 'O1', sku: 'ink' }, { op: 'cancel', order: 'O1' }, place('O2', [['ink', 2]])],
      expected: [
        'pen: 3 in stock at 50',
        'ink: 2 in stock at 150',
        'O1 placed: 2 pen, 2 ink; 400 authorised',
        'S1 for O1: 1 pen; captured 50 | O1 partially shipped',
        'O1 cancelled 2 ink; 300 of authorisation released | O1 partially shipped',
        'O1 cancelled 1 pen; 50 of authorisation released | O1 shipped',
        'O2 placed: 2 ink; 300 authorised',
      ],
      why: 'Cancelling the open pen leaves everything still active already shipped, so O1 counts as shipped; the released ink serves O2.',
    },
    {
      name: 'shortage, over-shipping, nothing to cancel, early and late returns',
      kind: 'failure',
      input: [stock('pen', 1, 50), place('O1', [['pen', 2]]), place('O1', [['pen', 1]]), ship('O1', [['pen', 2]]), ship('O1', [['pen', 1]]), { op: 'cancel', order: 'O1' }, { op: 'return', order: 'O1', sku: 'pen', qty: 1, day: 2 }, deliver('S1', 2), { op: 'return', order: 'O1', sku: 'pen', qty: 1, day: 10 }],
      expected: [
        'pen: 1 in stock at 50',
        'refused: only 1 pen available',
        'O1 placed: 1 pen; 50 authorised',
        'refused: O1 has only 1 pen left to ship',
        'S1 for O1: 1 pen; captured 50 | O1 shipped',
        'refused: O1 has nothing left to cancel',
        'refused: pen on O1 is not delivered yet',
        'S1 delivered | O1 delivered',
        'refused: return window for O1 closed on day 9',
      ],
      why: 'A refused placement creates no order, so O1 can be placed again. Delivered on day 2, the window closes on day 9.',
    },
    {
      name: 'the window counts from the item’s own delivery',
      kind: 'edge',
      input: [stock('pen', 10, 50), stock('ink', 5, 150), place('O1', [['pen', 1], ['ink', 1]]), ship('O1', [['pen', 1]]), ship('O1', [['ink', 1]]), deliver('S1', 1), deliver('S2', 6), { op: 'return', order: 'O1', sku: 'pen', qty: 1, day: 9 }, { op: 'return', order: 'O1', sku: 'ink', qty: 1, day: 9 }],
      expected: [
        'pen: 10 in stock at 50',
        'ink: 5 in stock at 150',
        'O1 placed: 1 pen, 1 ink; 200 authorised',
        'S1 for O1: 1 pen; captured 50 | O1 partially shipped',
        'S2 for O1: 1 ink; captured 150 | O1 shipped',
        'S1 delivered | O1 partially delivered',
        'S2 delivered | O1 delivered',
        'refused: return window for O1 closed on day 8',
        'O1 returned 1 ink; refunded 150; ink stock 5',
      ],
      why: 'The pen came on day 1, so its window closed on day 8 even though the order’s last delivery (the ink, day 6) keeps the ink returnable until day 13.',
    },
  ],
  invalid: [
    { name: 'unknown SKU', input: [place('O1', [['cap', 1]])], error: 'Unknown SKU', why: 'Not in the catalogue.' },
    { name: 'SKU not on the order', input: [stock('pen', 2, 50), stock('ink', 2, 150), place('O1', [['pen', 1]]), ship('O1', [['ink', 1]])], error: 'ink is not on O1', why: 'Cannot ship what was not ordered.' },
    { name: 'zero quantity', input: [stock('pen', 2, 50), place('O1', [['pen', 0]])], error: 'positive whole number', why: 'Meaningless line.' },
  ],
  edgeCases: ['Cancelling everything before any shipment (status cancelled, full release).', 'A return when two shipments carried the same SKU.', 'Delivering the same shipment twice.', 'Returning all units (refund equals capture).'],
  extensions: ['Split orders across warehouses (link with inventory allocation).', 'Exchanges instead of refunds.', 'Order events published for email and analytics.', 'Authorisation expiry and re-authorisation for slow shipments.'],
  alternatives: [
    { name: 'One stored status enum with transitions', tradeoff: 'Familiar; partial states multiply and must be kept in sync by hand.' },
    { name: 'Charge in full at placement', tradeoff: 'Simple; refunds for every cancellation, and charging before shipping is disallowed in some regions.' },
  ],
  tradeoffs: [
    { decision: 'Status', chose: 'Derived from quantities', gaveUp: 'Storing arbitrary admin statuses (e.g. on hold).' },
    { decision: 'Capture timing', chose: 'Per shipment', gaveUp: 'One single charge on the statement.' },
  ],
  hints: [
    'An order of 5 items ships 2 now and 3 later, and 1 is cancelled. What numbers does each line need?',
    'When should money move: at order, at shipment, or at delivery? What happens to the rest?',
    'Lines with five counters, shipments that reference lines, a payment record with invariants, and a status computed from the counters.',
  ],
  rubric: [
    { dimension: 'Fulfilment', weak: 'Whole order ships once.', solid: 'Partial shipments.', strong: 'Partial shipments, partial cancels, per-SKU returns.' },
    { dimension: 'Money', weak: 'One amount.', solid: 'Charge and refund.', strong: 'Authorise, capture per shipment, release, refund — invariants enforced.' },
    { dimension: 'State', weak: 'Stored flags.', solid: 'Enum.', strong: 'Derived status consistent by construction.' },
    { dimension: 'Stock', weak: 'Ignored.', solid: 'Decrement on order.', strong: 'Reserve, consume on ship, release on cancel, restock on return.' },
  ],
  requirementChanges: [
    { change: 'Digital goods that never ship.', impact: 'Lines complete at payment.', response: 'A line type that is shipped and delivered at placement, captured immediately.' },
    { change: '30-day returns for premium members.', impact: 'Policy per customer.', response: 'ReturnPolicy chosen per order at placement (WindowReturn(30)).' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Order: 3 mugs at 100. Ship 1, cancel the rest. Captured and released?', options: ['100 and 200', '300 and 0', '100 and 0'], answer: 0, why: 'Capture what shipped; release the open 2.' },
    { competency: 'conceptual', prompt: 'Why derive the order status instead of storing it?', answer: 'Status depends on several line quantities that change independently; deriving it guarantees it always matches them.', why: 'Single source of truth.' },
  ],
};
