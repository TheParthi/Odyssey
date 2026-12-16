// Planted bug: the retry does not exclude the restaurant that rejected, so the order can go straight back to it.
// Food Ordering System (lld-14), v2: requirement change "Restaurants may reject an order after it is placed."
// REJECTED is a terminal status reachable from PLACED; the kitchen is freed and the order is re-placed with the next-best restaurant.
// Orders walk a fixed status flow; listeners (observers) react to every status change.

const FLOW = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'];

class Restaurant {
  constructor(id, capacity, menu) {
    this.id = id;
    this.capacity = capacity;
    this.menu = menu;
    this.load = 0;
  }
  canServe(items) {
    return this.load < this.capacity && [...items.keys()].every((i) => this.menu.has(i));
  }
  quote(items) {
    let sum = 0;
    for (const [item, qty] of items) sum += (this.menu.get(item) ?? 0) * qty;
    return sum;
  }
}

class CheapestSelector {
  select(candidates, items) {
    let best = null;
    for (const r of candidates) if (r.canServe(items) && (best === null || r.quote(items) < best.quote(items))) best = r;
    return best;
  }
}

class Order {
  constructor(id, user, restaurant, total) {
    this.id = id;
    this.user = user;
    this.restaurant = restaurant;
    this.total = total;
    this.status = 'PLACED';
  }
}

class CustomerNotifier {
  onStatus(order) {
    return order.status === 'PLACED' ? null : `${order.user} notified`;
  }
}

class KitchenLoad {
  onStatus(order) {
    if (order.status === 'PLACED') order.restaurant.load += 1;
    if (order.status === 'READY' || order.status === 'CANCELLED' || order.status === 'REJECTED') order.restaurant.load -= 1;
    return null;
  }
}

class OrderService {
  constructor(selector, listeners) {
    this.selector = selector;
    this.listeners = listeners;
    this.restaurants = [];
    this.orders = new Map();
    this.seq = 1;
  }

  addRestaurant(r) {
    this.restaurants.push(r);
  }
  place(user, raw, excluded = []) {
    const items = new Map(Object.entries(raw));
    if (items.size === 0) throw new Error('Order is empty');
    for (const q of items.values()) if (!Number.isInteger(q) || q < 1) throw new Error('Quantity must be a whole number of at least 1');
    const r = this.selector.select(this.restaurants.filter((x) => !excluded.includes(x)), items);
    if (r === null) return 'refused: no restaurant can take this order';
    const order = new Order(`O${this.seq++}`, user, r, r.quote(items));
    order.raw = raw;
    order.excluded = excluded;
    this.orders.set(order.id, order);
    this.publish(order);
    return `${order.id} → ${r.id}, total ${order.total}`;
  }
  advance(id) {
    const order = this.get(id);
    const at = FLOW.indexOf(order.status);
    const next = FLOW[at + 1];
    if (order.status === 'CANCELLED' || order.status === 'REJECTED' || next === undefined) return `refused: ${id} already ${order.status}`;
    order.status = next;
    return this.publish(order);
  }
  cancel(id) {
    const order = this.get(id);
    if (order.status !== 'PLACED' && order.status !== 'ACCEPTED') return `refused: ${id} is ${order.status}`;
    order.status = 'CANCELLED';
    return this.publish(order);
  }
  reject(id) {
    const order = this.get(id);
    if (order.status !== 'PLACED') return `refused: ${id} is ${order.status}`;
    order.status = 'REJECTED';
    const line = this.publish(order);
    const retry = this.place(order.user, order.raw, [...order.excluded]);
    return `${line}; ${retry}`;
  }
  publish(order) {
    const notes = this.listeners.map((l) => l.onStatus(order)).filter((n) => n !== null);
    return `${order.id} ${order.status}${notes.length === 0 ? '' : ` (${notes.join(', ')})`}`;
  }
  get(id) {
    const o = this.orders.get(id);
    if (o === undefined) throw new Error(`Unknown order ${id}`);
    return o;
  }
}

function simulate(script) {
  const svc = new OrderService(new CheapestSelector(), [new KitchenLoad(), new CustomerNotifier()]);
  return script.map((o) => {
    switch (o.op) {
      case 'restaurant':
        svc.addRestaurant(new Restaurant(o.id, o.capacity, new Map(Object.entries(o.menu))));
        return `restaurant ${o.id}`;
      case 'order':
        return svc.place(o.user, o.items);
      case 'advance':
        return svc.advance(o.order);
      case 'reject':
        return svc.reject(o.order);
      case 'cancel':
        return svc.cancel(o.order);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
