// Planted bug: the oat-milk swap adds oat but still uses the milk, so it is an addition, not a replacement.
// Coffee Vending Machine (lld-37), v2: requirement change "Oat milk instead of milk."
// A SwapIngredient decorator replaces milk with oat in what the drink needs; nothing else changes.
// Add-ons are decorators that wrap a drink; a listener warns once when an ingredient runs low.

class BaseDrink {
  constructor(drinkName, cost, recipe) {
    this.drinkName = drinkName;
    this.cost = cost;
    this.recipe = recipe;
  }
  name() {
    return this.drinkName;
  }
  price() {
    return this.cost;
  }
  needs() {
    return this.recipe;
  }
}

// Decorator: wraps a beverage and adds a price and ingredients. Add-ons stack.
class AddOn {
  constructor(inner) {
    this.inner = inner;
  }
  name() {
    return `${this.inner.name()} + ${this.label()}`;
  }
  price() {
    return this.inner.price() + this.extraPrice();
  }
  needs() {
    const [ing, units] = this.extra();
    const merged = new Map(this.inner.needs());
    merged.set(ing, (merged.get(ing) ?? 0) + units);
    return [...merged.entries()];
  }
}

class ExtraShot extends AddOn {
  label() {
    return 'extra shot';
  }
  extraPrice() {
    return 30;
  }
  extra() {
    return ['coffee', 1];
  }
}

class Sugar extends AddOn {
  label() {
    return 'sugar';
  }
  extraPrice() {
    return 0;
  }
  extra() {
    return ['sugar', 1];
  }
}

class ExtraMilk extends AddOn {
  label() {
    return 'extra milk';
  }
  extraPrice() {
    return 20;
  }
  extra() {
    return ['milk', 1];
  }
}

// Decorator that replaces one ingredient with another (all of it, including earlier add-ons).
class SwapIngredient extends AddOn {
  constructor(inner, from, to, text, cost) {
    super(inner);
    this.from = from;
    this.to = to;
    this.text = text;
    this.cost = cost;
  }
  label() {
    return this.text;
  }
  extraPrice() {
    return this.cost;
  }
  needs() {
    const merged = new Map();
    for (const [ing, units] of this.inner.needs()) {
      merged.set(ing, (merged.get(ing) ?? 0) + units);
      if (ing === this.from) merged.set(this.to, (merged.get(this.to) ?? 0) + units);
    }
    return [...merged.entries()];
  }
}

// Factory: builds a drink from the menu and wraps the requested add-ons in order.
class Menu {
  constructor() {
    this.drinks = new Map([
      ['espresso', () => new BaseDrink('espresso', 100, [['coffee', 1], ['water', 1]])],
      ['latte', () => new BaseDrink('latte', 150, [['coffee', 1], ['water', 1], ['milk', 2]])],
      ['cappuccino', () => new BaseDrink('cappuccino', 140, [['coffee', 1], ['water', 1], ['milk', 1]])],
    ]);
    this.addons = new Map([
      ['extra-shot', (b) => new ExtraShot(b)],
      ['sugar', (b) => new Sugar(b)],
      ['extra-milk', (b) => new ExtraMilk(b)],
      ['oat-milk', (b) => new SwapIngredient(b, 'milk', 'oat', 'oat milk', 25)],
    ]);
  }
  build(drink, addons) {
    const make = this.drinks.get(drink);
    if (make === undefined) throw new Error(`Unknown drink ${drink}`);
    return addons.reduce((b, a) => {
      const wrap = this.addons.get(a);
      if (wrap === undefined) throw new Error(`Unknown add-on ${a}`);
      return wrap(b);
    }, make());
  }
}

// Alerts once when an ingredient drops below 2 units; refilling re-arms it.
class LowIngredientAlert {
  constructor() {
    this.alerted = new Set();
  }
  onLevel(ingredient, units) {
    if (units >= 2 || this.alerted.has(ingredient)) return null;
    this.alerted.add(ingredient);
    return `${ingredient} ${units} left`;
  }
  // A refill to 2 or more re-arms the warning; a refill that is still low does not warn by itself.
  onRefill(ingredient, units) {
    if (units >= 2) this.alerted.delete(ingredient);
  }
}

class IngredientStore {
  constructor() {
    this.units = new Map();
  }
  have(ing) {
    return this.units.get(ing) ?? 0;
  }
  add(ing, n) {
    this.units.set(ing, this.have(ing) + n);
  }
  take(needs) {
    for (const [ing, n] of needs) this.units.set(ing, this.have(ing) - n);
  }
  names() {
    return [...this.units.keys()].sort();
  }
}

class CoffeeMachine {
  constructor(menu, listeners) {
    this.menu = menu;
    this.listeners = listeners;
    this.store = new IngredientStore();
  }

  refill(ing, units) {
    if (!Number.isInteger(units) || units < 1) throw new Error('Refill must be a positive whole number');
    this.store.add(ing, units);
    for (const l of this.listeners) l.onRefill(ing, this.store.have(ing));
    return `${ing}: ${this.store.have(ing)}`;
  }

  order(drink, addons, paid) {
    if (!Number.isInteger(paid) || paid < 0) throw new Error('Payment must be a whole number of at least 0');
    const b = this.menu.build(drink, addons);
    if (paid < b.price()) return `refused: ${b.name()} costs ${b.price()}; ${paid} returned`;
    // Check every ingredient before touching any: a drink is made completely or not at all.
    for (const [ing, n] of b.needs()) {
      if (this.store.have(ing) < n) return `refused: not enough ${ing} for ${drink} (needs ${n}, has ${this.store.have(ing)}); ${paid} returned`;
    }
    this.store.take(b.needs());
    const low = b
      .needs()
      .map(([ing]) => ing)
      .sort()
      .flatMap((ing) => this.listeners.map((l) => l.onLevel(ing, this.store.have(ing))))
      .filter((x) => x !== null);
    const head = `${b.name()}: ${b.price()}, paid ${paid}, change ${paid - b.price()}`;
    return low.length === 0 ? head : `${head} | low: ${low.join(', ')}`;
  }

  stock() {
    const names = this.store.names();
    return names.length === 0 ? 'empty' : names.map((n) => `${n} ${this.store.have(n)}`).join(', ');
  }
}

function simulate(script) {
  const m = new CoffeeMachine(new Menu(), [new LowIngredientAlert()]);
  return script.map((o) => {
    switch (o.op) {
      case 'refill':
        return m.refill(o.ingredient, o.units);
      case 'order':
        return m.order(o.drink, o.addons, o.paid);
      case 'stock':
        return m.stock();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
