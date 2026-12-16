import { lldCredit, t, type LldProblem } from '../types.js';

export type FoodOp =
  | { readonly op: 'restaurant'; readonly id: string; readonly capacity: number; readonly menu: Readonly<Record<string, number>> }
  | { readonly op: 'order'; readonly user: string; readonly items: Readonly<Record<string, number>> }
  | { readonly op: 'advance'; readonly order: string }
  | { readonly op: 'cancel'; readonly order: string };

const FLOW = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'] as const;
type Status = (typeof FLOW)[number] | 'CANCELLED';

class Restaurant {
  load = 0;
  constructor(readonly id: string, readonly capacity: number, readonly menu: ReadonlyMap<string, number>) {}
  /** Sells every item and has kitchen room for one more order. */
  canServe(items: ReadonlyMap<string, number>): boolean {
    return this.load < this.capacity && [...items.keys()].every((i) => this.menu.has(i));
  }
  quote(items: ReadonlyMap<string, number>): number {
    let sum = 0;
    for (const [item, qty] of items) sum += (this.menu.get(item) ?? 0) * qty;
    return sum;
  }
}

interface RestaurantSelector {
  select(candidates: ReadonlyArray<Restaurant>, items: ReadonlyMap<string, number>): Restaurant | null;
}

/** The cheapest restaurant that can serve the whole order; earlier-registered wins a tie. */
class CheapestSelector implements RestaurantSelector {
  select(candidates: ReadonlyArray<Restaurant>, items: ReadonlyMap<string, number>): Restaurant | null {
    let best: Restaurant | null = null;
    for (const r of candidates) if (r.canServe(items) && (best === null || r.quote(items) < best.quote(items))) best = r;
    return best;
  }
}

class Order {
  status: Status = 'PLACED';
  constructor(readonly id: string, readonly user: string, readonly restaurant: Restaurant, readonly total: number) {}
}

interface OrderListener {
  /** Reacts to a status change; may return a note for the caller. */
  onStatus(order: Order): string | null;
}

class CustomerNotifier implements OrderListener {
  onStatus(order: Order): string | null {
    return order.status === 'PLACED' ? null : `${order.user} notified`;
  }
}

/** Kitchen load: an order occupies the kitchen from PLACED until READY (or cancellation). */
class KitchenLoad implements OrderListener {
  onStatus(order: Order): string | null {
    if (order.status === 'PLACED') order.restaurant.load += 1;
    if (order.status === 'READY' || order.status === 'CANCELLED') order.restaurant.load -= 1;
    return null;
  }
}

class OrderService {
  private readonly restaurants: Restaurant[] = [];
  private readonly orders = new Map<string, Order>();
  private seq = 1;
  constructor(private readonly selector: RestaurantSelector, private readonly listeners: ReadonlyArray<OrderListener>) {}

  addRestaurant(r: Restaurant): void {
    this.restaurants.push(r);
  }
  place(user: string, raw: Readonly<Record<string, number>>): string {
    const items = new Map(Object.entries(raw));
    if (items.size === 0) throw new Error('Order is empty');
    for (const q of items.values()) if (!Number.isInteger(q) || q < 1) throw new Error('Quantity must be a whole number of at least 1');
    const r = this.selector.select(this.restaurants, items);
    if (r === null) return 'refused: no restaurant can take this order';
    const order = new Order(`O${String(this.seq++)}`, user, r, r.quote(items));
    this.orders.set(order.id, order);
    this.publish(order);
    return `${order.id} → ${r.id}, total ${String(order.total)}`;
  }
  advance(id: string): string {
    const order = this.get(id);
    const at = FLOW.indexOf(order.status as (typeof FLOW)[number]);
    const next = FLOW[at + 1];
    if (order.status === 'CANCELLED' || next === undefined) return `refused: ${id} already ${order.status}`;
    order.status = next;
    return this.publish(order);
  }
  cancel(id: string): string {
    const order = this.get(id);
    if (order.status !== 'PLACED' && order.status !== 'ACCEPTED') return `refused: ${id} is ${order.status}`;
    order.status = 'CANCELLED';
    return this.publish(order);
  }
  private publish(order: Order): string {
    const notes = this.listeners.map((l) => l.onStatus(order)).filter((n): n is string => n !== null);
    return `${order.id} ${order.status}${notes.length === 0 ? '' : ` (${notes.join(', ')})`}`;
  }
  private get(id: string): Order {
    const o = this.orders.get(id);
    if (o === undefined) throw new Error(`Unknown order ${id}`);
    return o;
  }
}

function simulate(ops: ReadonlyArray<FoodOp>): string[] {
  const svc = new OrderService(new CheapestSelector(), [new KitchenLoad(), new CustomerNotifier()]);
  return ops.map((o) => {
    switch (o.op) {
      case 'restaurant':
        svc.addRestaurant(new Restaurant(o.id, o.capacity, new Map(Object.entries(o.menu))));
        return `restaurant ${o.id}`;
      case 'order':
        return svc.place(o.user, o.items);
      case 'advance':
        return svc.advance(o.order);
      case 'cancel':
        return svc.cancel(o.order);
    }
  });
}

const source = { number: 14, title: 'Food Ordering System', level: 'Intermediate', origin: 'owner-brief' } as const;
const two: ReadonlyArray<FoodOp> = [
  { op: 'restaurant', id: 'R1', capacity: 1, menu: { burger: 120, fries: 50 } },
  { op: 'restaurant', id: 'R2', capacity: 2, menu: { burger: 100, fries: 60, shake: 80 } },
];
const twoOut = ['restaurant R1', 'restaurant R2'];
const adv = (order: string): FoodOp => ({ op: 'advance', order });

export const l14: LldProblem<ReadonlyArray<FoodOp>, string[]> = {
  id: 'lld-14',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD food ordering system', url: 'https://www.techinterview.org/post/3233465495/lld-food-ordering-system/' },
    { label: 'LLD collection (kumaransg) — FoodKart', url: 'https://github.com/kumaransg/LLD/tree/main/FoodKart' },
    { label: 'awesome-low-level-design — Food Delivery Service', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/food-delivery-service.md' },
  ]),
  statement:
    'Design food ordering: restaurants publish menus and a kitchen capacity; a customer orders items, and the system picks the cheapest restaurant that sells all of them and has kitchen room. The order then moves through placed → accepted → preparing → ready → picked up → delivered, the customer is notified at each step, and it can be cancelled only before preparation starts.',
  functional: ['Register restaurants with menus and capacity.', 'Place an order at the cheapest restaurant able to serve it.', 'Advance an order through its lifecycle with notifications.', 'Cancel before preparation; free kitchen capacity when ready or cancelled.'],
  nonFunctional: ['Selection rule replaceable (rating, distance).', 'Side effects of status changes added without editing the order flow.'],
  clarifying: [
    { question: 'Split an order across restaurants?', assumption: 'No; one restaurant must serve everything.' },
    { question: 'What does capacity count?', assumption: 'Orders in the kitchen: from placed until ready.' },
    { question: 'Cancellation window?', assumption: 'While placed or accepted.' },
  ],
  entities: [
    { name: 'OrderService', responsibility: 'Places, advances and cancels orders; publishes status changes.' },
    { name: 'Restaurant', responsibility: 'Menu, capacity and current load; prices an order.' },
    { name: 'Order', responsibility: 'Customer, restaurant, total and status.' },
    { name: 'RestaurantSelector', responsibility: 'Rule for choosing a restaurant.' },
    { name: 'CheapestSelector', responsibility: 'Lowest total among those able to serve.' },
    { name: 'OrderListener', responsibility: 'Something that reacts to status changes.' },
    { name: 'CustomerNotifier', responsibility: 'Tells the customer about progress.' },
    { name: 'KitchenLoad', responsibility: 'Tracks how many orders occupy each kitchen.' },
  ],
  relationships: [
    { from: 'OrderService', to: 'Restaurant', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Registered restaurants.' },
    { from: 'OrderService', to: 'Order', kind: 'composition', multiplicity: '1 → 0..*', why: 'Orders are created by the service.' },
    { from: 'Order', to: 'Restaurant', kind: 'association', multiplicity: '0..* → 1', why: 'Each order is cooked by one restaurant.' },
    { from: 'OrderService', to: 'RestaurantSelector', kind: 'association', multiplicity: '1 → 1', why: 'Selection is delegated.' },
    { from: 'CheapestSelector', to: 'RestaurantSelector', kind: 'realization', multiplicity: '', why: 'One selection rule.' },
    { from: 'OrderService', to: 'OrderListener', kind: 'association', multiplicity: '1 → 0..*', why: 'Status changes are published to listeners.' },
    { from: 'CustomerNotifier', to: 'OrderListener', kind: 'realization', multiplicity: '', why: 'One reaction to status changes.' },
    { from: 'KitchenLoad', to: 'OrderListener', kind: 'realization', multiplicity: '', why: 'Another reaction to status changes.' },
  ],
  model: {
    types: [
      t('svc', 'OrderService', 'class', ['addRestaurant:ordering', 'place:ordering', 'advance:ordering', 'cancel:ordering', '-publish:ordering'], [['restaurants', 'rest'], ['orders', 'order'], ['selector', 'sel'], ['listeners', 'lis']]),
      t('rest', 'Restaurant', 'class', ['canServe:menu', 'quote:menu']),
      t('order', 'Order', 'class', ['status:lifecycle'], [['restaurant', 'rest']]),
      t('sel', 'RestaurantSelector', 'interface', ['select:selection']),
      t('cheap', 'CheapestSelector', 'class', ['select:selection'], [], ['sel']),
      t('lis', 'OrderListener', 'interface', ['onStatus:events']),
      t('notify', 'CustomerNotifier', 'class', ['onStatus:events'], [], ['lis']),
      t('load', 'KitchenLoad', 'class', ['onStatus:events'], [], ['lis']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'RestaurantSelector', why: 'Selection by price today, by rating or distance tomorrow.' },
    { name: 'Observer', where: 'OrderListener', why: 'Notifications and capacity tracking react to status changes without the order flow knowing about them.' },
    { name: 'State machine as data', where: 'FLOW', why: 'The allowed sequence is one list, so “next status” cannot skip a step.' },
  ],
  simulate,
  code: [
    { src: "const FLOW = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'] as const;", what: 'The lifecycle as an ordered list.', why: 'Advancing is “take the next one”, so steps cannot be skipped.', how: 'CANCELLED sits outside the list.' },
    { src: 'return this.load < this.capacity && [...items.keys()].every((i) => this.menu.has(i));', what: 'Can this restaurant take the order?', why: 'Both menu and kitchen room matter.', how: 'Load is maintained by the KitchenLoad listener.' },
    { src: 'for (const r of candidates) if (r.canServe(items) && (best === null || r.quote(items) < best.quote(items))) best = r;', what: 'Cheapest eligible restaurant.', why: 'The stated selection rule.', how: 'Strict < keeps the earlier one on ties.' },
    { src: "if (order.status === 'READY' || order.status === 'CANCELLED') order.restaurant.load -= 1;", what: 'Kitchen room is freed when food is ready or the order is cancelled.', why: 'Capacity is about cooking, not delivery.', how: 'Runs as a listener on every status change.' },
    { src: "if (order.status !== 'PLACED' && order.status !== 'ACCEPTED') return `refused: ${id} is ${order.status}`;", what: 'Cancellation window.', why: 'Once cooking starts the restaurant has spent the ingredients.', how: 'A refusal with the current status.' },
  ],
  sample: [...two, { op: 'order', user: 'ana', items: { burger: 1, fries: 1 } }, adv('O1')],
  cases: [
    { name: 'cheapest restaurant, full lifecycle', kind: 'example', input: [...two, { op: 'order', user: 'ana', items: { burger: 1, fries: 1 } }, adv('O1'), adv('O1'), adv('O1'), adv('O1'), adv('O1'), adv('O1')], expected: [...twoOut, 'O1 → R2, total 160', 'O1 ACCEPTED (ana notified)', 'O1 PREPARING (ana notified)', 'O1 READY (ana notified)', 'O1 PICKED_UP (ana notified)', 'O1 DELIVERED (ana notified)', 'refused: O1 already DELIVERED'], why: 'R1 would cost 170, R2 160.' },
    { name: 'only one restaurant sells it', kind: 'edge', input: [...two, { op: 'order', user: 'ana', items: { shake: 2 } }, { op: 'order', user: 'raj', items: { pizza: 1 } }], expected: [...twoOut, 'O1 → R2, total 160', 'refused: no restaurant can take this order'], why: 'Menus filter candidates before price.' },
    { name: 'capacity and cancellation', kind: 'failure', input: [...two, { op: 'order', user: 'raj', items: { burger: 1 } }, { op: 'order', user: 'kim', items: { burger: 1 } }, { op: 'order', user: 'lee', items: { burger: 1 } }, { op: 'order', user: 'max', items: { burger: 1 } }, { op: 'cancel', order: 'O1' }, { op: 'order', user: 'max', items: { burger: 1 } }, adv('O2'), adv('O2'), { op: 'cancel', order: 'O2' }], expected: [...twoOut, 'O1 → R2, total 100', 'O2 → R2, total 100', 'O3 → R1, total 120', 'refused: no restaurant can take this order', 'O1 CANCELLED (raj notified)', 'O4 → R2, total 100', 'O2 ACCEPTED (kim notified)', 'O2 PREPARING (kim notified)', 'refused: O2 is PREPARING'], why: 'A full kitchen is skipped; cancelling frees room; cooking cannot be cancelled.' },
  ],
  invalid: [
    { name: 'empty order', input: [...two, { op: 'order', user: 'a', items: {} }], error: 'Order is empty', why: 'Nothing to cook.' },
    { name: 'zero quantity', input: [...two, { op: 'order', user: 'a', items: { burger: 0 } }], error: 'Quantity must be', why: 'Quantities are positive.' },
    { name: 'unknown order', input: [...two, adv('O9')], error: 'Unknown order', why: 'Only placed orders exist.' },
  ],
  edgeCases: ['Two restaurants with the same total.', 'Advancing a delivered order.', 'Cancelling an accepted order (allowed).', 'All kitchens full.'],
  extensions: ['Delivery partner assignment at READY.', 'Ratings that feed a rating-based selector.', 'Order tracking with timestamps per status.'],
  alternatives: [
    { name: 'Status updates calling notifications directly', tradeoff: 'Less indirection; every new side effect edits the order flow.' },
    { name: 'One State class per status', tradeoff: 'Per-status behaviour in classes; heavy for a mostly linear flow.' },
  ],
  tradeoffs: [
    { decision: 'Lifecycle', chose: 'Ordered list + cancel window', gaveUp: 'Branching flows (e.g. rejected by restaurant).' },
    { decision: 'Selection', chose: 'Price only', gaveUp: 'Distance, rating, preparation time.' },
  ],
  hints: ['What must be true for a restaurant to accept an order?', 'Which things happen “whenever the status changes”?', 'A selector strategy for choosing, an ordered lifecycle, and listeners for notification and kitchen load.'],
  rubric: [
    { dimension: 'Lifecycle', weak: 'Free-form status strings.', solid: 'Enum.', strong: 'Enforced order with a cancellation window.' },
    { dimension: 'Selection', weak: 'First restaurant.', solid: 'Cheapest.', strong: 'Pluggable selector respecting menu and capacity.' },
    { dimension: 'Side effects', weak: 'Inline.', solid: 'Helper method.', strong: 'Observers for notifications and capacity.' },
    { dimension: 'Capacity', weak: 'Ignored.', solid: 'Counter.', strong: 'Counter updated by lifecycle events, freed on cancel.' },
  ],
  requirementChanges: [
    { change: 'Restaurants may reject an order after it is placed.', impact: 'A new branch from PLACED.', response: 'Add REJECTED as a terminal status reachable from PLACED; KitchenLoad frees capacity on it; the selector retries the next-best restaurant.' },
    { change: 'Choose by rating, with price as a tie-breaker.', impact: 'Selection only.', response: 'A RatingSelector; nothing else changes.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'R1 (cap 1, load 1) and R2 (cap 2, load 2) both sell burgers. A burger order gives…', options: ['R1', 'R2', 'refused'], answer: 2, why: 'Both kitchens are full.' },
    { competency: 'conceptual', prompt: 'Why is kitchen load updated by a listener rather than inside advance()?', answer: 'Load is a reaction to status changes; as a listener it sees every change (placing, readiness, cancellation) without the flow code knowing about capacity.', why: 'Observer decouples side effects.' },
  ],
};
