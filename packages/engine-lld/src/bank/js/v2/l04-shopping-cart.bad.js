// Planted bug: the promotion makes every second pen free instead of every third.
// Shopping Cart (lld-04), v2: requirement change "Buy 2 pens, get 1 free."
// A separate Promotion (line-level deal) sits beside the coupons; the coupon classes are untouched.
// Prices are in cents. Coupons are interchangeable discount rules.

class Product {
  constructor(sku, name, price, stock) {
    this.sku = sku;
    this.name = name;
    this.price = price;
    this.stock = stock;
  }
}

class Catalog {
  constructor() {
    this.products = new Map();
  }
  add(p) {
    this.products.set(p.sku, p);
  }
  get(sku) {
    const p = this.products.get(sku);
    if (p === undefined) throw new Error(`Unknown product ${sku}`);
    return p;
  }
}

class CartLine {
  constructor(product, qty) {
    this.product = product;
    this.qty = qty;
  }
  amount() {
    return this.product.price * this.qty;
  }
}

class PercentOff {
  constructor(percent) {
    this.percent = percent;
  }
  discount(subtotal) {
    return Math.floor((subtotal * this.percent) / 100);
  }
}

class MinSpendFlatOff {
  constructor(off, minSpend) {
    this.off = off;
    this.minSpend = minSpend;
  }
  discount(subtotal) {
    return subtotal >= this.minSpend ? this.off : 0;
  }
}

class BuyTwoGetOneFree {
  constructor(sku) {
    this.sku = sku;
  }
  discount(lines) {
    const line = lines.get(this.sku);
    if (line === undefined) return 0;
    return Math.floor(line.qty / 2) * line.product.price;
  }
}

const COUPONS = { SAVE10: new PercentOff(10), FLAT5: new MinSpendFlatOff(500, 3000) };

class Cart {
  constructor(catalog) {
    this.lines = new Map();
    this.coupon = null;
    this.promotions = [];
    this.catalog = catalog;
  }

  add(sku, qty) {
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a whole number of at least 1');
    const product = this.catalog.get(sku);
    const already = this.lines.get(sku)?.qty ?? 0;
    if (already + qty > product.stock) return `refused: only ${product.stock} of ${product.name} in stock`;
    const line = this.lines.get(sku) ?? new CartLine(product, 0);
    line.qty += qty;
    this.lines.set(sku, line);
    return `added ${qty} × ${product.name}`;
  }
  remove(sku) {
    return this.lines.delete(sku) ? `removed ${sku}` : `nothing to remove for ${sku}`;
  }
  apply(code) {
    const coupon = COUPONS[code];
    if (coupon === undefined) throw new Error(`Unknown coupon ${code}`);
    this.coupon = coupon;
    return `coupon ${code} applied`;
  }
  promote(sku) {
    const product = this.catalog.get(sku);
    this.promotions.push(new BuyTwoGetOneFree(sku));
    return `promotion buy 2 get 1 free on ${product.name}`;
  }
  totals() {
    const subtotal = [...this.lines.values()].reduce((s, l) => s + l.amount(), 0);
    const promo = this.promotions.reduce((s, p) => s + p.discount(this.lines), 0);
    const discount = Math.min(subtotal, promo + (this.coupon?.discount(subtotal - promo) ?? 0));
    return { subtotal, discount, total: subtotal - discount };
  }
  checkout() {
    if (this.lines.size === 0) return 'refused: cart is empty';
    const { total } = this.totals();
    for (const line of this.lines.values()) line.product.stock -= line.qty;
    this.lines.clear();
    this.coupon = null;
    return `order placed: ${total}`;
  }
}

function simulate(script) {
  const catalog = new Catalog();
  const cart = new Cart(catalog);
  return script.map((o) => {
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
        return `subtotal ${x.subtotal}, discount ${x.discount}, total ${x.total}`;
      }
      case 'promotion':
        return cart.promote(o.sku);
      case 'checkout':
        return cart.checkout();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
