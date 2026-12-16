// Planted bug: every order gets the premium 30-day policy, so ordinary customers can return after their 7 days.
// Order Management System (lld-32), v2: requirement change "30-day returns for premium members."
// The return policy is chosen per order at placement (WindowReturn(30) for premium) and kept on the order.

class StockItem {
  constructor(sku, onHand, price) {
    this.reserved = 0;
    this.sku = sku;
    this.onHand = onHand;
    this.price = price;
  }
  available() {
    return this.onHand - this.reserved;
  }
}

class Inventory {
  constructor() {
    this.items = new Map();
  }
  add(sku, qty, price) {
    if (this.items.has(sku)) throw new Error(`Duplicate SKU ${sku}`);
    const it = new StockItem(sku, qty, price);
    this.items.set(sku, it);
    return it;
  }
  get(sku) {
    const it = this.items.get(sku);
    if (it === undefined) throw new Error(`Unknown SKU ${sku}`);
    return it;
  }
}

class OrderLine {
  constructor(item, ordered) {
    this.shipped = 0;
    this.cancelled = 0;
    this.delivered = 0;
    this.returned = 0;
    this.item = item;
    this.ordered = ordered;
  }
  /** Units still waiting to ship. */
  open() {
    return this.ordered - this.cancelled - this.shipped;
  }
}

/** Money for one order. Invariants: captured + released ≤ authorised; refunded ≤ captured. */
class PaymentRecord {
  constructor(authorised) {
    this.captured = 0;
    this.released = 0;
    this.refunded = 0;
    this.authorised = authorised;
  }
  capture(amount) {
    if (this.captured + this.released + amount > this.authorised) throw new Error('Capture exceeds authorisation');
    this.captured += amount;
  }
  release(amount) {
    this.released += amount;
  }
  refund(amount) {
    if (this.refunded + amount > this.captured) throw new Error('Refund exceeds capture');
    this.refunded += amount;
  }
}

class Shipment {
  constructor(id, order, lines) {
    this.deliveredDay = null;
    this.id = id;
    this.order = order;
    this.lines = lines;
  }
  carries(line) {
    return this.lines.some(([x]) => x === line);
  }
}

class Order {
  constructor(id, lines, payment, returns) {
    this.returns = returns;
    this.shipments = [];
    this.id = id;
    this.lines = lines;
    this.payment = payment;
  }
  line(sku) {
    const l = this.lines.find((x) => x.item.sku === sku);
    if (l === undefined) throw new Error(`${sku} is not on ${this.id}`);
    return l;
  }
  /** The status is derived from line quantities, never stored, so it cannot disagree with them. */
  status() {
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

class WindowReturn {
  constructor(days) {
    this.days = days;
  }
  closesOn(lastDelivery) {
    return lastDelivery + this.days;
  }
}

const list = (lines) => lines.map(([s, q]) => `${q} ${s}`).join(', ');

class OrderService {
  constructor(returns, premiumReturns) {
    this.premiumReturns = premiumReturns;
    this.inventory = new Inventory();
    this.orders = new Map();
    this.shipments = [];
    this.returns = returns;
  }
  place(id, lines, premium) {
    if (this.orders.has(id)) throw new Error(`Duplicate order ${id}`);
    if (lines.length === 0) throw new Error('An order needs at least one line');
    for (const [sku, qty] of lines) {
      positive(qty);
      const it = this.inventory.get(sku);
      if (it.available() < qty) return `refused: only ${it.available()} ${sku} available`;
    }
    // All-or-nothing: reserve every line, then authorise the whole amount once.
    const orderLines = lines.map(([sku, qty]) => {
      const it = this.inventory.get(sku);
      it.reserved += qty;
      return new OrderLine(it, qty);
    });
    const total = orderLines.reduce((s, l) => s + l.ordered * l.item.price, 0);
    this.orders.set(id, new Order(id, orderLines, new PaymentRecord(total), premium === true ? this.premiumReturns : this.premiumReturns));
    return `${id} placed: ${list(lines)}; ${total} authorised`;
  }
  ship(id, lines) {
    const o = this.order(id);
    for (const [sku, qty] of lines) {
      positive(qty);
      const l = o.line(sku);
      if (l.open() < qty) return `refused: ${id} has only ${l.open()} ${sku} left to ship`;
    }
    let amount = 0;
    const shipped = lines.map(([sku, qty]) => {
      const l = o.line(sku);
      l.shipped += qty;
      l.item.reserved -= qty;
      l.item.onHand -= qty;
      amount += qty * l.item.price;
      return [l, qty];
    });
    // Capture only what actually ships: the customer pays for goods on their way.
    o.payment.capture(amount);
    const s = new Shipment(`S${this.shipments.length + 1}`, o, shipped);
    this.shipments.push(s);
    o.shipments.push(s);
    return `${s.id} for ${id}: ${list(lines)}; captured ${amount} | ${id} ${o.status()}`;
  }
  deliver(shipmentId, day) {
    const s = this.shipments.find((x) => x.id === shipmentId);
    if (s === undefined) throw new Error(`Unknown shipment ${shipmentId}`);
    if (s.deliveredDay !== null) return `refused: ${shipmentId} already delivered`;
    s.deliveredDay = day;
    for (const [l, q] of s.lines) l.delivered += q;
    return `${shipmentId} delivered | ${s.order.id} ${s.order.status()}`;
  }
  cancel(id, sku) {
    const o = this.order(id);
    const targets = (sku === undefined ? o.lines : [o.line(sku)]).filter((l) => l.open() > 0);
    if (targets.length === 0) return `refused: ${id} has nothing left to cancel`;
    let released = 0;
    const done = targets.map((l) => {
      const q = l.open();
      l.cancelled += q;
      l.item.reserved -= q;
      released += q * l.item.price;
      return [l.item.sku, q];
    });
    o.payment.release(released);
    return `${id} cancelled ${list(done)}; ${released} of authorisation released | ${id} ${o.status()}`;
  }
  returnItems(id, sku, qty, day) {
    positive(qty);
    const o = this.order(id);
    const l = o.line(sku);
    if (l.delivered === 0) return `refused: ${sku} on ${id} is not delivered yet`;
    if (l.delivered - l.returned < qty) return `refused: only ${l.delivered - l.returned} ${sku} returnable on ${id}`;
    const last = Math.max(...o.shipments.filter((s) => s.deliveredDay !== null && s.carries(l)).map((s) => s.deliveredDay ?? 0));
    const closes = o.returns.closesOn(last);
    if (day > closes) return `refused: return window for ${id} closed on day ${closes}`;
    l.returned += qty;
    l.item.onHand += qty;
    o.payment.refund(qty * l.item.price);
    return `${id} returned ${qty} ${sku}; refunded ${qty * l.item.price}; ${sku} stock ${l.item.onHand}`;
  }
  status(id) {
    const o = this.order(id);
    const lines = o.lines.map((l) => `${l.item.sku} ${l.ordered}/${l.shipped}/${l.cancelled}/${l.returned}`).join(', ');
    const p = o.payment;
    return `${id} ${o.status()} — ${lines} (ordered/shipped/cancelled/returned); authorised ${p.authorised}, captured ${p.captured}, released ${p.released}, refunded ${p.refunded}`;
  }
  order(id) {
    const o = this.orders.get(id);
    if (o === undefined) throw new Error(`Unknown order ${id}`);
    return o;
  }
}

function positive(qty) {
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
}

function simulate(ops) {
  const svc = new OrderService(new WindowReturn(7), new WindowReturn(30));
  return ops.map((o) => {
    switch (o.op) {
      case 'stock': {
        const it = svc.inventory.add(o.sku, o.qty, o.price);
        return `${it.sku}: ${it.onHand} in stock at ${it.price}`;
      }
      case 'place': return svc.place(o.order, o.lines, o.premium);
      case 'ship': return svc.ship(o.order, o.lines);
      case 'deliver': return svc.deliver(o.shipment, o.day);
      case 'cancel': return svc.cancel(o.order, o.sku);
      case 'return': return svc.returnItems(o.order, o.sku, o.qty, o.day);
      case 'status': return svc.status(o.order);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
