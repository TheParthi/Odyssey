import { lldCredit, t, type LldProblem } from '../types.js';

export type CartOp =
  | { readonly op: 'product'; readonly sku: string; readonly name: string; readonly price: number; readonly stock: number }
  | { readonly op: 'add'; readonly sku: string; readonly qty: number }
  | { readonly op: 'remove'; readonly sku: string }
  | { readonly op: 'coupon'; readonly code: string }
  | { readonly op: 'total' }
  | { readonly op: 'checkout' };

class Product {
  constructor(readonly sku: string, readonly name: string, readonly price: number, public stock: number) {}
}

class Catalog {
  private readonly products = new Map<string, Product>();
  add(p: Product): void {
    this.products.set(p.sku, p);
  }
  get(sku: string): Product {
    const p = this.products.get(sku);
    if (p === undefined) throw new Error(`Unknown product ${sku}`);
    return p;
  }
}

class CartLine {
  constructor(readonly product: Product, public qty: number) {}
  amount(): number {
    return this.product.price * this.qty;
  }
}

interface Coupon {
  discount(subtotal: number): number;
}

class PercentOff implements Coupon {
  constructor(private readonly percent: number) {}
  discount(subtotal: number): number {
    return Math.floor((subtotal * this.percent) / 100);
  }
}

class MinSpendFlatOff implements Coupon {
  constructor(private readonly off: number, private readonly minSpend: number) {}
  discount(subtotal: number): number {
    return subtotal >= this.minSpend ? this.off : 0;
  }
}

const COUPONS: Readonly<Record<string, Coupon>> = { SAVE10: new PercentOff(10), FLAT5: new MinSpendFlatOff(500, 3000) };

class Cart {
  private readonly lines = new Map<string, CartLine>();
  private coupon: Coupon | null = null;
  constructor(private readonly catalog: Catalog) {}

  add(sku: string, qty: number): string {
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a whole number of at least 1');
    const product = this.catalog.get(sku);
    const already = this.lines.get(sku)?.qty ?? 0;
    if (already + qty > product.stock) return `refused: only ${String(product.stock)} of ${product.name} in stock`;
    const line = this.lines.get(sku) ?? new CartLine(product, 0);
    line.qty += qty;
    this.lines.set(sku, line);
    return `added ${String(qty)} × ${product.name}`;
  }
  remove(sku: string): string {
    return this.lines.delete(sku) ? `removed ${sku}` : `nothing to remove for ${sku}`;
  }
  apply(code: string): string {
    const coupon = COUPONS[code];
    if (coupon === undefined) throw new Error(`Unknown coupon ${code}`);
    this.coupon = coupon;
    return `coupon ${code} applied`;
  }
  totals(): { subtotal: number; discount: number; total: number } {
    const subtotal = [...this.lines.values()].reduce((s, l) => s + l.amount(), 0);
    const discount = Math.min(subtotal, this.coupon?.discount(subtotal) ?? 0);
    return { subtotal, discount, total: subtotal - discount };
  }
  checkout(): string {
    if (this.lines.size === 0) return 'refused: cart is empty';
    const { total } = this.totals();
    for (const line of this.lines.values()) line.product.stock -= line.qty;
    this.lines.clear();
    this.coupon = null;
    return `order placed: ${String(total)}`;
  }
}

function simulate(ops: ReadonlyArray<CartOp>): string[] {
  const catalog = new Catalog();
  const cart = new Cart(catalog);
  return ops.map((o) => {
    switch (o.op) {
      case 'product':
        catalog.add(new Product(o.sku, o.name, o.price, o.stock));
        return `product ${o.sku}`;
      case 'add':
        return cart.add(o.sku, o.qty);
      case 'remove':
        return cart.remove(o.sku);
      case 'coupon':
        return cart.apply(o.code);
      case 'total': {
        const x = cart.totals();
        return `subtotal ${String(x.subtotal)}, discount ${String(x.discount)}, total ${String(x.total)}`;
      }
      case 'checkout':
        return cart.checkout();
    }
  });
}

const source = { number: 4, title: 'Shopping Cart', level: 'Beginner', origin: 'owner-brief' } as const;
const shop: ReadonlyArray<CartOp> = [
  { op: 'product', sku: 'A', name: 'Pen', price: 150, stock: 10 },
  { op: 'product', sku: 'B', name: 'Book', price: 1200, stock: 2 },
];
const shopOut = ['product A', 'product B'];

export const l04: LldProblem<ReadonlyArray<CartOp>, string[]> = {
  id: 'lld-04',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD shopping cart checkout', url: 'https://www.techinterview.org/post/3233464444/lld-shopping-cart-checkout/' }]),
  statement:
    'Design a shopping cart: shoppers add and remove products, see a subtotal, apply one coupon (a percentage off, or a flat amount off above a minimum spend), and check out, which takes the items out of stock and empties the cart.',
  functional: ['Add a quantity of a product; adding again increases the line.', 'Remove a product line.', 'Apply one coupon; show subtotal, discount, total.', 'Checkout reduces stock and clears the cart.'],
  nonFunctional: ['Money in integer cents; totals never negative.', 'New coupon types without changing Cart.'],
  clarifying: [
    { question: 'How many coupons?', assumption: 'One; applying another replaces it.' },
    { question: 'Stock check timing?', assumption: 'On add (including what is already in the cart) and committed at checkout.' },
    { question: 'Coupon below minimum spend?', assumption: 'Accepted but gives 0 until the cart qualifies.' },
  ],
  entities: [
    { name: 'Cart', responsibility: 'Holds lines and the coupon; computes totals; checks out.' },
    { name: 'CartLine', responsibility: 'A product and a quantity, and their amount.' },
    { name: 'Catalog', responsibility: 'Finds products by SKU.' },
    { name: 'Product', responsibility: 'Name, price and stock of one SKU.' },
    { name: 'Coupon', responsibility: 'The discount contract.' },
    { name: 'PercentOff', responsibility: 'A percentage of the subtotal, rounded down.' },
    { name: 'MinSpendFlatOff', responsibility: 'A fixed amount when the subtotal reaches a minimum.' },
  ],
  relationships: [
    { from: 'Cart', to: 'CartLine', kind: 'composition', multiplicity: '1 → 0..*', why: 'Lines exist only within a cart.' },
    { from: 'CartLine', to: 'Product', kind: 'association', multiplicity: '0..* → 1', why: 'A line refers to a catalogue product.' },
    { from: 'Cart', to: 'Coupon', kind: 'association', multiplicity: '1 → 0..1', why: 'At most one coupon at a time.' },
    { from: 'PercentOff', to: 'Coupon', kind: 'realization', multiplicity: '', why: 'One discount rule.' },
    { from: 'MinSpendFlatOff', to: 'Coupon', kind: 'realization', multiplicity: '', why: 'Another discount rule.' },
    { from: 'Cart', to: 'Catalog', kind: 'dependency', multiplicity: '1 → 1', why: 'Cart looks products up when adding.' },
  ],
  model: {
    types: [
      t('cart', 'Cart', 'class', ['add:cart', 'remove:cart', 'apply:cart', 'totals:cart', 'checkout:cart'], [['lines', 'line'], ['coupon', 'coupon'], ['catalog', 'cat']]),
      t('line', 'CartLine', 'class', ['amount:cart'], [['product', 'prod']]),
      t('cat', 'Catalog', 'class', ['add:catalogue', 'get:catalogue'], [['products', 'prod']]),
      t('prod', 'Product', 'class', ['stock:catalogue']),
      t('coupon', 'Coupon', 'interface', ['discount:pricing']),
      t('pct', 'PercentOff', 'class', ['discount:pricing'], [], ['coupon']),
      t('flat', 'MinSpendFlatOff', 'class', ['discount:pricing'], [], ['coupon']),
    ],
  },
  patterns: [{ name: 'Strategy', where: 'Coupon, PercentOff, MinSpendFlatOff', why: 'Marketing invents new discount rules constantly; each is a class, and the cart only calls discount(subtotal).' }],
  simulate,
  code: [
    { src: 'interface Coupon {', what: 'The discount contract.', why: 'Cart depends on the idea of a discount, not on each rule.', how: 'Each rule implements discount(subtotal).' },
    { src: 'return Math.floor((subtotal * this.percent) / 100);', what: 'Percentage rounded down to a whole cent.', why: 'Rounding must be stated; rounding down never over-discounts.', how: 'Integer cents in, integer cents out.' },
    { src: 'const already = this.lines.get(sku)?.qty ?? 0;', what: 'Counts what is already in the cart.', why: 'Two adds of 2 must not slip past a stock of 3.', how: 'Missing line means 0.' },
    { src: 'const discount = Math.min(subtotal, this.coupon?.discount(subtotal) ?? 0);', what: 'Discount capped at the subtotal.', why: 'A flat coupon on a tiny cart must not produce a negative total.', how: 'No coupon gives 0.' },
    { src: 'for (const line of this.lines.values()) line.product.stock -= line.qty;', what: 'Checkout commits stock.', why: 'Stock changes only when an order is placed, not while browsing.', how: 'Then the cart and coupon are cleared.', alternative: 'Reserve stock on add with a timeout (common for limited drops).' },
  ],
  sample: [...shop, { op: 'add', sku: 'A', qty: 2 }, { op: 'add', sku: 'B', qty: 2 }, { op: 'coupon', code: 'SAVE10' }, { op: 'total' }, { op: 'checkout' }],
  cases: [
    { name: 'percent coupon and checkout', kind: 'example', input: [...shop, { op: 'add', sku: 'A', qty: 2 }, { op: 'add', sku: 'B', qty: 2 }, { op: 'coupon', code: 'SAVE10' }, { op: 'total' }, { op: 'checkout' }, { op: 'add', sku: 'B', qty: 1 }], expected: [...shopOut, 'added 2 × Pen', 'added 2 × Book', 'coupon SAVE10 applied', 'subtotal 2700, discount 270, total 2430', 'order placed: 2430', 'refused: only 0 of Book in stock'], why: 'Checkout reduces stock.' },
    { name: 'minimum spend reached by adding more', kind: 'edge', input: [...shop, { op: 'add', sku: 'A', qty: 2 }, { op: 'add', sku: 'B', qty: 2 }, { op: 'coupon', code: 'FLAT5' }, { op: 'total' }, { op: 'add', sku: 'A', qty: 2 }, { op: 'total' }], expected: [...shopOut, 'added 2 × Pen', 'added 2 × Book', 'coupon FLAT5 applied', 'subtotal 2700, discount 0, total 2700', 'added 2 × Pen', 'subtotal 3000, discount 500, total 2500'], why: 'Exactly the minimum qualifies; lines merge.' },
    { name: 'stock and empty cart', kind: 'failure', input: [...shop, { op: 'add', sku: 'B', qty: 2 }, { op: 'add', sku: 'B', qty: 1 }, { op: 'remove', sku: 'B' }, { op: 'checkout' }], expected: [...shopOut, 'added 2 × Book', 'refused: only 2 of Book in stock', 'removed B', 'refused: cart is empty'], why: 'Existing quantity counts against stock; empty checkout is refused.' },
  ],
  invalid: [
    { name: 'unknown coupon', input: [...shop, { op: 'coupon', code: 'FREE' }], error: 'Unknown coupon', why: 'Coupons must exist.' },
    { name: 'zero quantity', input: [...shop, { op: 'add', sku: 'A', qty: 0 }], error: 'Quantity must be', why: 'Quantities are positive whole numbers.' },
    { name: 'unknown product', input: [{ op: 'add', sku: 'Z', qty: 1 }], error: 'Unknown product', why: 'Only catalogued products can be added.' },
  ],
  edgeCases: ['Subtotal exactly at the minimum spend.', 'Flat discount larger than the subtotal.', 'Adding the same product twice.', 'Checkout of an empty cart.'],
  extensions: ['Stacking rules for several coupons.', 'Tax lines per category.', 'Saved carts per user.'],
  alternatives: [
    { name: 'Discount as a switch on coupon type in Cart', tradeoff: 'Quick for two rules; every new rule edits Cart.' },
    { name: 'Reserve stock on add', tradeoff: 'Prevents disappointment at checkout; needs expiry of abandoned reservations.' },
  ],
  tradeoffs: [
    { decision: 'Stock commit', chose: 'At checkout', gaveUp: 'Guaranteed availability while browsing.' },
    { decision: 'Rounding', chose: 'Round discounts down', gaveUp: 'Banker’s rounding (slightly kinder to customers).' },
  ],
  hints: ['What goes wrong if you store prices as 12.99?', 'Which part will marketing change every month?', 'Put each discount rule behind one interface; cap the discount; check stock including the cart’s own quantity.'],
  rubric: [
    { dimension: 'Money', weak: 'Floats.', solid: 'Integer cents.', strong: 'Integer cents with stated rounding and caps.' },
    { dimension: 'Extensibility', weak: 'Switch on coupon type.', solid: 'Coupon classes.', strong: 'Strategy with eligibility inside the rule.' },
    { dimension: 'Stock', weak: 'Unchecked.', solid: 'Checked on add.', strong: 'Includes existing lines; committed at checkout.' },
    { dimension: 'Model', weak: 'Arrays of numbers.', solid: 'Lines and products.', strong: 'Clear ownership between cart, lines and catalogue.' },
  ],
  requirementChanges: [
    { change: 'Buy 2 pens, get 1 free.', impact: 'A discount that depends on lines, not just the subtotal.', response: 'Widen the Coupon interface to receive the lines (discount(lines, subtotal)) — or add a separate Promotion interface for line-level deals.' },
    { change: 'Limited drops: hold stock for 10 minutes when added.', impact: 'Stock changes on add and must be released on expiry.', response: 'A Reservation with an expiry per line; a sweeper releases expired holds.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Subtotal 999 with SAVE10. Discount?', options: ['99', '100', '99.9'], answer: 0, why: '10% of 999 = 99.9, rounded down to 99 cents.' },
    { competency: 'applicative', prompt: 'Add a “20% off over 5000” coupon. What changes?', answer: 'A new Coupon class combining the threshold and percentage, registered in COUPONS; Cart is unchanged.', why: 'Open for extension, closed for modification.' },
  ],
};
