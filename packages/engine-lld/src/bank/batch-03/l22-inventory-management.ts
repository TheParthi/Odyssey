import { lldCredit, t, type LldProblem } from '../types.js';

export type InvOp =
  | { readonly op: 'add'; readonly sku: string; readonly name: string; readonly threshold: number }
  | { readonly op: 'strategy'; readonly name: 'most-stock' | 'single' }
  | { readonly op: 'receive'; readonly warehouse: string; readonly sku: string; readonly qty: number }
  | { readonly op: 'reserve'; readonly order: string; readonly sku: string; readonly qty: number }
  | { readonly op: 'release'; readonly order: string }
  | { readonly op: 'ship'; readonly order: string }
  | { readonly op: 'transfer'; readonly from: string; readonly to: string; readonly sku: string; readonly qty: number }
  | { readonly op: 'stock'; readonly sku: string };

class Product {
  constructor(readonly sku: string, readonly name: string, readonly threshold: number) {}
  isLow(available: number): boolean {
    return available < this.threshold;
  }
}

class Warehouse {
  private readonly onHand = new Map<string, number>();
  private readonly reserved = new Map<string, number>();
  constructor(readonly name: string) {}
  held(sku: string): number {
    return this.onHand.get(sku) ?? 0;
  }
  reservedOf(sku: string): number {
    return this.reserved.get(sku) ?? 0;
  }
  free(sku: string): number {
    return this.held(sku) - this.reservedOf(sku);
  }
  add(sku: string, qty: number): void {
    this.onHand.set(sku, this.held(sku) + qty);
  }
  remove(sku: string, qty: number): void {
    this.onHand.set(sku, this.held(sku) - qty);
  }
  reserve(sku: string, qty: number): void {
    this.reserved.set(sku, this.reservedOf(sku) + qty);
  }
  unreserve(sku: string, qty: number): void {
    this.reserved.set(sku, this.reservedOf(sku) - qty);
  }
}

type Allocation = ReadonlyArray<readonly [Warehouse, number]>;

/** Decides which warehouses fill an order line. Returns null when it cannot. */
interface AllocationStrategy {
  readonly label: string;
  allocate(sku: string, qty: number, warehouses: ReadonlyArray<Warehouse>): Allocation | null;
}

const byMostFree = (sku: string, ws: ReadonlyArray<Warehouse>): Warehouse[] =>
  ws.filter((w) => w.free(sku) > 0).sort((a, b) => b.free(sku) - a.free(sku) || a.name.localeCompare(b.name));

class MostStockFirst implements AllocationStrategy {
  readonly label = 'most stock first (may split)';
  allocate(sku: string, qty: number, warehouses: ReadonlyArray<Warehouse>): Allocation | null {
    const out: Array<readonly [Warehouse, number]> = [];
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

class SingleWarehouse implements AllocationStrategy {
  readonly label = 'single warehouse';
  allocate(sku: string, qty: number, warehouses: ReadonlyArray<Warehouse>): Allocation | null {
    const w = byMostFree(sku, warehouses).find((x) => x.free(sku) >= qty);
    return w === undefined ? null : [[w, qty]];
  }
}

/** Observer: told the available quantity after every stock change. */
interface StockListener {
  onChange(product: Product, available: number): string | null;
}

class LowStockAlert implements StockListener {
  private readonly alerted = new Set<string>();
  onChange(product: Product, available: number): string | null {
    const low = product.isLow(available);
    if (low && !this.alerted.has(product.sku)) {
      this.alerted.add(product.sku);
      return `alert: ${product.name} low (${String(available)} < ${String(product.threshold)})`;
    }
    if (!low && this.alerted.delete(product.sku)) return `${product.name} restocked (${String(available)})`;
    return null;
  }
}

class Reservation {
  state: 'held' | 'shipped' | 'released' = 'held';
  constructor(readonly order: string, readonly product: Product, readonly lines: Allocation) {}
  total(): number {
    return this.lines.reduce((s, [, q]) => s + q, 0);
  }
}

class Inventory {
  private readonly products = new Map<string, Product>();
  private readonly warehouses: Warehouse[] = [];
  private readonly reservations = new Map<string, Reservation>();
  private readonly listeners: StockListener[] = [new LowStockAlert()];
  strategy: AllocationStrategy = new MostStockFirst();

  addProduct(sku: string, name: string, threshold: number): string {
    if (this.products.has(sku)) throw new Error(`Duplicate SKU ${sku}`);
    if (!Number.isInteger(threshold) || threshold < 0) throw new Error('Threshold must be a whole number of at least 0');
    this.products.set(sku, new Product(sku, name, threshold));
    return `${name} (${sku}): alert below ${String(threshold)}`;
  }

  receive(warehouse: string, sku: string, qty: number): string {
    const p = this.product(sku);
    const w = this.warehouse(warehouse, true);
    w.add(sku, positive(qty));
    return this.notify(p, `${w.name} +${String(qty)} ${p.name} (${w.name} has ${String(w.held(sku))})`);
  }

  reserve(order: string, sku: string, qty: number): string {
    const p = this.product(sku);
    positive(qty);
    if (this.reservations.has(order)) return `refused: order ${order} already exists`;
    if (this.available(sku) < qty) return `refused: only ${String(this.available(sku))} ${p.name} available`;
    const lines = this.strategy.allocate(sku, qty, this.warehouses);
    if (lines === null) return `refused: no single warehouse has ${String(qty)} ${p.name}`;
    for (const [w, q] of lines) w.reserve(sku, q);
    this.reservations.set(order, new Reservation(order, p, lines));
    const where = lines.map(([w, q]) => `${w.name} ${String(q)}`).join(', ');
    return this.notify(p, `${order} reserved ${String(qty)} ${p.name} (${where})`);
  }

  release(order: string): string {
    const r = this.reservation(order);
    if (r.state !== 'held') return `refused: ${order} is already ${r.state}`;
    for (const [w, q] of r.lines) w.unreserve(r.product.sku, q);
    r.state = 'released';
    return this.notify(r.product, `${order} released ${String(r.total())} ${r.product.name}`);
  }

  ship(order: string): string {
    const r = this.reservation(order);
    if (r.state !== 'held') return `refused: ${order} is already ${r.state}`;
    // Shipping turns a reservation into a removal: both counts fall, availability does not change.
    for (const [w, q] of r.lines) {
      w.unreserve(r.product.sku, q);
      w.remove(r.product.sku, q);
    }
    r.state = 'shipped';
    return this.notify(r.product, `${order} shipped ${String(r.total())} ${r.product.name}`);
  }

  transfer(from: string, to: string, sku: string, qty: number): string {
    const p = this.product(sku);
    positive(qty);
    if (from === to) throw new Error('Transfer needs two different warehouses');
    const src = this.warehouse(from, false);
    if (src.free(sku) < qty) return `refused: ${from} has only ${String(src.free(sku))} free ${p.name}`;
    const dst = this.warehouse(to, true);
    src.remove(sku, qty);
    dst.add(sku, qty);
    return this.notify(p, `moved ${String(qty)} ${p.name} ${from} → ${to}`);
  }

  stock(sku: string): string {
    const p = this.product(sku);
    const parts = this.warehouses.filter((w) => w.held(sku) > 0 || w.reservedOf(sku) > 0).map((w) => `${w.name} ${String(w.held(sku))} (${String(w.reservedOf(sku))} reserved)`);
    return `${p.name}: ${parts.length === 0 ? 'none held' : parts.join(', ')}; available ${String(this.available(sku))}`;
  }

  private available(sku: string): number {
    return this.warehouses.reduce((s, w) => s + w.free(sku), 0);
  }
  private notify(p: Product, message: string): string {
    const notes = this.listeners.map((l) => l.onChange(p, this.available(p.sku))).filter((n): n is string => n !== null);
    return [message, ...notes].join(' | ');
  }
  private product(sku: string): Product {
    const p = this.products.get(sku);
    if (p === undefined) throw new Error(`Unknown SKU ${sku}`);
    return p;
  }
  private warehouse(name: string, create: boolean): Warehouse {
    let w = this.warehouses.find((x) => x.name === name);
    if (w === undefined) {
      if (!create) throw new Error(`Unknown warehouse ${name}`);
      w = new Warehouse(name);
      this.warehouses.push(w);
    }
    return w;
  }
  private reservation(order: string): Reservation {
    const r = this.reservations.get(order);
    if (r === undefined) throw new Error(`Unknown order ${order}`);
    return r;
  }
}

function positive(qty: number): number {
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number');
  return qty;
}

function simulate(ops: ReadonlyArray<InvOp>): string[] {
  const inv = new Inventory();
  return ops.map((o) => {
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
    }
  });
}

const source = { number: 22, title: 'Inventory Management', level: 'Intermediate', origin: 'owner-brief' } as const;
const add = (threshold: number): InvOp => ({ op: 'add', sku: 'W', name: 'widget', threshold });
const receive = (warehouse: string, qty: number): InvOp => ({ op: 'receive', warehouse, sku: 'W', qty });
const reserve = (order: string, qty: number): InvOp => ({ op: 'reserve', order, sku: 'W', qty });

export const l22: LldProblem<ReadonlyArray<InvOp>, string[]> = {
  id: 'lld-22',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD inventory management system', url: 'https://www.techinterview.org/post/3233464456/lld-inventory-management-system/' },
    { label: 'low-level-design-primer — questions list (inventory prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
  ]),
  statement:
    'Design inventory for a business with several warehouses: receive stock, reserve it for orders (possibly split across warehouses, depending on an allocation policy), ship or release reservations, transfer stock between warehouses, and raise a low-stock alert once when available stock falls below a product’s threshold — and a restock notice when it recovers.',
  functional: [
    'Register products with a low-stock threshold.',
    'Receive stock into a warehouse.',
    'Reserve stock for an order using the current allocation policy.',
    'Ship (consume) or release (return) a reservation.',
    'Transfer free stock between warehouses.',
    'Alert once on low stock; announce recovery.',
  ],
  nonFunctional: ['Never sell stock that is reserved for someone else.', 'Allocation policy swappable at runtime.', 'Alerts do not repeat on every change while stock stays low.'],
  clarifying: [
    { question: 'What does “available” mean?', assumption: 'On hand minus reserved, across all warehouses.' },
    { question: 'May one order be split across warehouses?', assumption: 'Depends on the policy: most-stock-first may split; single-warehouse may not.' },
    { question: 'Can reserved stock be transferred?', assumption: 'No — only free stock moves.' },
    { question: 'Is a reservation partial if stock is short?', assumption: 'No; all or nothing.' },
  ],
  entities: [
    { name: 'Inventory', responsibility: 'Facade for every stock operation; checks rules and notifies listeners.' },
    { name: 'Product', responsibility: 'SKU, name and low-stock threshold.' },
    { name: 'Warehouse', responsibility: 'On-hand and reserved counts per SKU.' },
    { name: 'Reservation', responsibility: 'An order’s held quantity per warehouse and its state.' },
    { name: 'AllocationStrategy', responsibility: 'Picks warehouses for a reservation.' },
    { name: 'MostStockFirst', responsibility: 'Fills from the warehouse with the most free stock, splitting if needed.' },
    { name: 'SingleWarehouse', responsibility: 'Uses one warehouse that can fill the whole line.' },
    { name: 'StockListener', responsibility: 'Reacts to the new available quantity.' },
    { name: 'LowStockAlert', responsibility: 'Alerts once when low; announces restock.' },
  ],
  relationships: [
    { from: 'Inventory', to: 'Warehouse', kind: 'composition', multiplicity: '1 → 0..*', why: 'Warehouses are created on first receipt.' },
    { from: 'Inventory', to: 'Product', kind: 'composition', multiplicity: '1 → 0..*', why: 'The catalogue of SKUs.' },
    { from: 'Inventory', to: 'Reservation', kind: 'composition', multiplicity: '1 → 0..*', why: 'One per order.' },
    { from: 'Inventory', to: 'AllocationStrategy', kind: 'association', multiplicity: '1 → 1', why: 'The current allocation policy.' },
    { from: 'Inventory', to: 'StockListener', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Told after every stock change.' },
    { from: 'Reservation', to: 'Warehouse', kind: 'association', multiplicity: '1 → 1..*', why: 'Remembers where the stock is held.' },
    { from: 'MostStockFirst', to: 'AllocationStrategy', kind: 'realization', multiplicity: '', why: 'One allocation policy.' },
    { from: 'SingleWarehouse', to: 'AllocationStrategy', kind: 'realization', multiplicity: '', why: 'One allocation policy.' },
    { from: 'LowStockAlert', to: 'StockListener', kind: 'realization', multiplicity: '', why: 'One stock observer.' },
  ],
  model: {
    types: [
      t('inv', 'Inventory', 'class', ['receive:stock', 'reserve:stock', 'release:stock', 'ship:stock', 'transfer:stock', 'stock:stock', '-notify:stock'], [['products', 'prod'], ['warehouses', 'wh'], ['reservations', 'res'], ['strategy', 'alloc'], ['listeners', 'lis']]),
      t('prod', 'Product', 'class', ['isLow:alerting']),
      t('wh', 'Warehouse', 'class', ['free:counts', 'add:counts', 'remove:counts', 'reserve:counts', 'unreserve:counts']),
      t('res', 'Reservation', 'class', ['total:query'], [['product', 'prod'], ['lines', 'wh']]),
      t('alloc', 'AllocationStrategy', 'interface', ['allocate:allocation']),
      t('most', 'MostStockFirst', 'class', ['allocate:allocation'], [], ['alloc']),
      t('single', 'SingleWarehouse', 'class', ['allocate:allocation'], [], ['alloc']),
      t('lis', 'StockListener', 'interface', ['onChange:alerting']),
      t('low', 'LowStockAlert', 'class', ['onChange:alerting'], [], ['lis']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'AllocationStrategy', why: 'Split-to-ship-faster versus one-parcel-per-order is a business choice that changes; the reservation logic around it does not.' },
    { name: 'Observer', where: 'StockListener / LowStockAlert', why: 'Alerting, reordering and dashboards react to stock changes without the stock code knowing about them.' },
    { name: 'Facade', where: 'Inventory', why: 'Callers see six verbs, not warehouses and maps.' },
  ],
  simulate,
  code: [
    { src: 'return this.held(sku) - this.reservedOf(sku);', what: 'Free stock = on hand − reserved.', why: 'Reserved units are promised to someone.', how: 'Every check uses free, not on-hand.' },
    { src: 'ws.filter((w) => w.free(sku) > 0).sort((a, b) => b.free(sku) - a.free(sku) || a.name.localeCompare(b.name));', what: 'Warehouses ordered by free stock, ties by name.', why: 'Deterministic allocation.', how: 'Shared by both policies.' },
    { src: 'if (!low && this.alerted.delete(product.sku)) return `${product.name} restocked (${String(available)})`;', what: 'Restock notice only after an alert.', why: 'Avoid noise on every change.', how: 'The alerted set is the observer’s memory.' },
    { src: 'if (this.available(sku) < qty) return `refused: only ${String(this.available(sku))} ${p.name} available`;', what: 'All-or-nothing check before allocating.', why: 'Distinguishes “not enough anywhere” from “policy cannot fit it”.', how: 'The policy is asked only when the total is enough.' },
    { src: '// Shipping turns a reservation into a removal: both counts fall, availability does not change.', what: 'Ship = unreserve + remove.', why: 'Stock was already unavailable once reserved.', how: 'So shipping never triggers a new alert.' },
    { src: 'if (src.free(sku) < qty) return `refused: ${from} has only ${String(src.free(sku))} free ${p.name}`;', what: 'Only free stock moves.', why: 'Moving reserved stock would break the reservation’s lines.', how: 'Reserved stock must be released first.' },
  ],
  sample: [add(5), receive('A', 6), reserve('O1', 2)],
  cases: [
    {
      name: 'split reservation, alert, ship and restock',
      kind: 'example',
      input: [add(5), receive('A', 6), receive('B', 4), reserve('O1', 7), { op: 'stock', sku: 'W' }, { op: 'ship', order: 'O1' }, receive('A', 5)],
      expected: [
        'widget (W): alert below 5',
        'A +6 widget (A has 6)',
        'B +4 widget (B has 4)',
        'O1 reserved 7 widget (A 6, B 1) | alert: widget low (3 < 5)',
        'widget: A 6 (6 reserved), B 4 (1 reserved); available 3',
        'O1 shipped 7 widget',
        'A +5 widget (A has 5) | widget restocked (8)',
      ],
      why: 'Most-stock-first takes A’s 6 then 1 from B; shipping changes nothing about availability, so no second alert.',
    },
    {
      name: 'single-warehouse policy needs a transfer',
      kind: 'edge',
      input: [add(2), { op: 'strategy', name: 'single' }, receive('A', 3), receive('B', 3), reserve('O1', 4), { op: 'transfer', from: 'B', to: 'A', sku: 'W', qty: 2 }, reserve('O1', 4), { op: 'release', order: 'O1' }],
      expected: [
        'widget (W): alert below 2',
        'allocation: single warehouse',
        'A +3 widget (A has 3)',
        'B +3 widget (B has 3)',
        'refused: no single warehouse has 4 widget',
        'moved 2 widget B → A',
        'O1 reserved 4 widget (A 4)',
        'O1 released 4 widget',
      ],
      why: 'Six are available in total, but no warehouse alone has four until the transfer. Available 2 is not below 2.',
    },
    {
      name: 'shortage, reserved stock cannot move, double release',
      kind: 'failure',
      input: [add(1), receive('A', 2), reserve('O1', 5), reserve('O1', 2), { op: 'transfer', from: 'A', to: 'B', sku: 'W', qty: 1 }, { op: 'release', order: 'O1' }, { op: 'release', order: 'O1' }, { op: 'ship', order: 'O1' }],
      expected: [
        'widget (W): alert below 1',
        'A +2 widget (A has 2)',
        'refused: only 2 widget available',
        'O1 reserved 2 widget (A 2) | alert: widget low (0 < 1)',
        'refused: A has only 0 free widget',
        'O1 released 2 widget | widget restocked (2)',
        'refused: O1 is already released',
        'refused: O1 is already released',
      ],
      why: 'A refused reservation leaves no order behind, so O1 can be retried; a released reservation cannot be released or shipped.',
    },
  ],
  invalid: [
    { name: 'unknown SKU', input: [receive('A', 1)], error: 'Unknown SKU', why: 'Products must be registered first.' },
    { name: 'zero quantity', input: [add(1), receive('A', 0)], error: 'positive whole number', why: 'A receipt of nothing is a mistake.' },
    { name: 'transfer to itself', input: [add(1), receive('A', 2), { op: 'transfer', from: 'A', to: 'A', sku: 'W', qty: 1 }], error: 'two different warehouses', why: 'Meaningless move.' },
    { name: 'unknown order', input: [{ op: 'ship', order: 'O9' }], error: 'Unknown order', why: 'Nothing reserved under that id.' },
  ],
  edgeCases: ['A new SKU whose first receipt is already below threshold.', 'Allocation ties between warehouses with equal free stock.', 'Release after a transfer moved other stock out of that warehouse.', 'An order line exactly equal to total availability.'],
  extensions: ['Reservations that expire if unpaid after N minutes.', 'Nearest-warehouse allocation using the delivery address.', 'Automatic purchase orders as a second listener.', 'Batch/expiry tracking (FEFO) for perishables.'],
  alternatives: [
    { name: 'Decrement stock at order time, no reservations', tradeoff: 'Simpler, but cancelled orders must add stock back and counts are wrong while payment is pending.' },
    { name: 'Alert inside every method', tradeoff: 'No listener interface, but every new reaction edits the stock code.' },
  ],
  tradeoffs: [
    { decision: 'Reservation granularity', chose: 'Per warehouse lines', gaveUp: 'A single number per order (cannot release to the right place).' },
    { decision: 'Alert repetition', chose: 'Once per low period', gaveUp: 'Repeated reminders while still low.' },
  ],
  hints: [
    'What is the difference between stock on the shelf and stock you can sell?',
    'Two orders arrive for the last unit. Which one gets it, and what does the other see?',
    'Warehouses keep on-hand and reserved counts; reservations remember per-warehouse lines; an allocation strategy chooses warehouses; listeners react to the new available total.',
  ],
  rubric: [
    { dimension: 'Correctness', weak: 'One stock number.', solid: 'On-hand and reserved.', strong: 'Free stock everywhere; shipping does not double-count.' },
    { dimension: 'Policy', weak: 'Hard-coded warehouse choice.', solid: 'One policy.', strong: 'Swappable strategies with deterministic ties.' },
    { dimension: 'Alerts', weak: 'None or spam.', solid: 'Threshold alert.', strong: 'Observer with once-per-episode alerting and recovery.' },
    { dimension: 'Lifecycle', weak: 'No order states.', solid: 'Reserve/ship.', strong: 'Reserve, ship, release with state checks and all-or-nothing.' },
  ],
  requirementChanges: [
    { change: 'Ship from the warehouse nearest the customer.', impact: 'Allocation needs a location.', response: 'A NearestWarehouse strategy; reserve() passes the delivery address.' },
    { change: 'Notify purchasing automatically on low stock.', impact: 'A new reaction.', response: 'A ReorderListener added to the listener list; stock code unchanged.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'A has 5 free, B has 5 free. Most-stock-first, reserve 7. Which lines?', options: ['A 5, B 2', 'A 7', 'B 5, A 2'], answer: 0, why: 'Ties broken by name: A first, then 2 from B.' },
    { competency: 'conceptual', prompt: 'Why does shipping a reservation not trigger a low-stock alert?', answer: 'The units stopped being available when reserved; shipping only removes them from the shelf, so the available total is unchanged.', why: 'Available = on hand − reserved.' },
  ],
};
