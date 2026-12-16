// Planted bug: the reorder listener does not remember it already asked, so every change while stock is low sends another reorder.
// Inventory Management (lld-22), v2: requirement change "Notify purchasing automatically on low stock."
// A ReorderListener joins the listener list; the stock code is unchanged.
// Allocation is a swappable strategy; a low-stock listener observes every change in availability.

class Product {
  constructor(sku, name, threshold) {
    this.sku = sku;
    this.name = name;
    this.threshold = threshold;
  }
  isLow(available) {
    return available < this.threshold;
  }
}

class Warehouse {
  constructor(name) {
    this.name = name;
    this.onHand = new Map();
    this.reserved = new Map();
  }
  held(sku) {
    return this.onHand.get(sku) ?? 0;
  }
  reservedOf(sku) {
    return this.reserved.get(sku) ?? 0;
  }
  free(sku) {
    return this.held(sku) - this.reservedOf(sku);
  }
  add(sku, qty) {
    this.onHand.set(sku, this.held(sku) + qty);
  }
  remove(sku, qty) {
    this.onHand.set(sku, this.held(sku) - qty);
  }
  reserve(sku, qty) {
    this.reserved.set(sku, this.reservedOf(sku) + qty);
  }
  unreserve(sku, qty) {
    this.reserved.set(sku, this.reservedOf(sku) - qty);
  }
}

const byMostFree = (sku, ws) =>
  ws.filter((w) => w.free(sku) > 0).sort((a, b) => b.free(sku) - a.free(sku) || a.name.localeCompare(b.name));

class MostStockFirst {
  constructor() {
    this.label = 'most stock first (may split)';
  }
  allocate(sku, qty, warehouses) {
    const out = [];
    let left = qty;
    for (const w of byMostFree(sku, warehouses)) {
      if (left === 0) break;
      const take = Math.min(left, w.free(sku));
      out.push([w, take]);
      left -= take;
    }
    return left === 0 ? out : null;
  }
}

class SingleWarehouse {
  constructor() {
    this.label = 'single warehouse';
  }
  allocate(sku, qty, warehouses) {
    const w = byMostFree(sku, warehouses).find((x) => x.free(sku) >= qty);
    return w === undefined ? null : [[w, qty]];
  }
}

/** Observer: told the available quantity after every stock change. */
class LowStockAlert {
  constructor() {
    this.alerted = new Set();
  }
  onChange(product, available) {
    const low = product.isLow(available);
    if (low && !this.alerted.has(product.sku)) {
      this.alerted.add(product.sku);
      return `alert: ${product.name} low (${available} < ${product.threshold})`;
    }
    if (!low && this.alerted.delete(product.sku)) return `${product.name} restocked (${available})`;
    return null;
  }
}

/** Observer: asks purchasing for a reorder once each time a product falls low. */
class ReorderListener {
  constructor() {
    this.quantities = new Map();
    this.requested = new Set();
  }
  setReorder(sku, qty) {
    this.quantities.set(sku, qty);
  }
  onChange(product, available) {
    const qty = this.quantities.get(product.sku);
    if (qty === undefined) return null;
    if (!product.isLow(available)) {
      this.requested.delete(product.sku);
      return null;
    }
    this.requested.add(product.sku);
    return `purchasing: reorder ${qty} ${product.name}`;
  }
}

class Reservation {
  constructor(order, product, lines) {
    this.order = order;
    this.product = product;
    this.lines = lines;
    this.state = 'held';
  }
  total() {
    return this.lines.reduce((s, [, q]) => s + q, 0);
  }
}

class Inventory {
  constructor() {
    this.products = new Map();
    this.warehouses = [];
    this.reservations = new Map();
    this.reorders = new ReorderListener();
    this.listeners = [new LowStockAlert(), this.reorders];
    this.strategy = new MostStockFirst();
  }

  addProduct(sku, name, threshold) {
    if (this.products.has(sku)) throw new Error(`Duplicate SKU ${sku}`);
    if (!Number.isInteger(threshold) || threshold < 0) throw new Error('Threshold must be a whole number of at least 0');
    this.products.set(sku, new Product(sku, name, threshold));
    return `${name} (${sku}): alert below ${threshold}`;
  }

  receive(warehouse, sku, qty) {
    const p = this.product(sku);
    const w = this.warehouse(warehouse, true);
    w.add(sku, positive(qty));
    return this.notify(p, `${w.name} +${qty} ${p.name} (${w.name} has ${w.held(sku)})`);
  }

  reserve(order, sku, qty) {
    const p = this.product(sku);
    positive(qty);
    if (this.reservations.has(order)) return `refused: order ${order} already exists`;
    if (this.available(sku) < qty) return `refused: only ${this.available(sku)} ${p.name} available`;
    const lines = this.strategy.allocate(sku, qty, this.warehouses);
    if (lines === null) return `refused: no single warehouse has ${qty} ${p.name}`;
    for (const [w, q] of lines) w.reserve(sku, q);
    this.reservations.set(order, new Reservation(order, p, lines));
    const where = lines.map(([w, q]) => `${w.name} ${q}`).join(', ');
    return this.notify(p, `${order} reserved ${qty} ${p.name} (${where})`);
  }

  release(order) {
    const r = this.reservation(order);
    if (r.state !== 'held') return `refused: ${order} is already ${r.state}`;
    for (const [w, q] of r.lines) w.unreserve(r.product.sku, q);
    r.state = 'released';
    return this.notify(r.product, `${order} released ${r.total()} ${r.product.name}`);
  }

  ship(order) {
    const r = this.reservation(order);
    if (r.state !== 'held') return `refused: ${order} is already ${r.state}`;
    // Shipping turns a reservation into a removal: both counts fall, availability does not change.
    for (const [w, q] of r.lines) {
      w.unreserve(r.product.sku, q);
      w.remove(r.product.sku, q);
    }
    r.state = 'shipped';
    return this.notify(r.product, `${order} shipped ${r.total()} ${r.product.name}`);
  }

  transfer(from, to, sku, qty) {
    const p = this.product(sku);
    positive(qty);
    if (from === to) throw new Error('Transfer needs two different warehouses');
    const src = this.warehouse(from, false);
    if (src.free(sku) < qty) return `refused: ${from} has only ${src.free(sku)} free ${p.name}`;
    const dst = this.warehouse(to, true);
    src.remove(sku, qty);
    dst.add(sku, qty);
    return this.notify(p, `moved ${qty} ${p.name} ${from} → ${to}`);
  }

  reorder(sku, qty) {
    const p = this.product(sku);
    this.reorders.setReorder(sku, positive(qty));
    return `reorder ${p.name}: ${qty} when below ${p.threshold}`;
  }
  stock(sku) {
    const p = this.product(sku);
    const parts = this.warehouses.filter((w) => w.held(sku) > 0 || w.reservedOf(sku) > 0).map((w) => `${w.name} ${w.held(sku)} (${w.reservedOf(sku)} reserved)`);
    return `${p.name}: ${parts.length === 0 ? 'none held' : parts.join(', ')}; available ${this.available(sku)}`;
  }

  available(sku) {
    return this.warehouses.reduce((s, w) => s + w.free(sku), 0);
  }
  notify(p, message) {
    const notes = this.listeners.map((l) => l.onChange(p, this.available(p.sku))).filter((n) => n !== null);
    return [message, ...notes].join(' | ');
  }
  product(sku) {
    const p = this.products.get(sku);
    if (p === undefined) throw new Error(`Unknown SKU ${sku}`);
    return p;
  }
  warehouse(name, create) {
    let w = this.warehouses.find((x) => x.name === name);
    if (w === undefined) {
      if (!create) throw new Error(`Unknown warehouse ${name}`);
      w = new Warehouse(name);
      this.warehouses.push(w);
    }
    return w;
  }
  reservation(order) {
    const r = this.reservations.get(order);
    if (r === undefined) throw new Error(`Unknown order ${order}`);
    return r;
  }
}

function positive(qty) {
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
  return qty;
}

function simulate(script) {
  const inv = new Inventory();
  return script.map((o) => {
    switch (o.op) {
      case 'add':
        return inv.addProduct(o.sku, o.name, o.threshold);
      case 'strategy':
        inv.strategy = o.name === 'single' ? new SingleWarehouse() : new MostStockFirst();
        return `allocation: ${inv.strategy.label}`;
      case 'receive':
        return inv.receive(o.warehouse, o.sku, o.qty);
      case 'reserve':
        return inv.reserve(o.order, o.sku, o.qty);
      case 'release':
        return inv.release(o.order);
      case 'ship':
        return inv.ship(o.order);
      case 'transfer':
        return inv.transfer(o.from, o.to, o.sku, o.qty);
      case 'stock':
        return inv.stock(o.sku);
      case 'reorder':
        return inv.reorder(o.sku, o.qty);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
