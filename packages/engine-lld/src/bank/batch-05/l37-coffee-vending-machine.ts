import { lldCredit, t, type LldProblem } from '../types.js';

export type CoffeeOp =
  | { readonly op: 'refill'; readonly ingredient: string; readonly units: number }
  | { readonly op: 'order'; readonly drink: string; readonly addons: ReadonlyArray<string>; readonly paid: number }
  | { readonly op: 'stock' };

type Needs = ReadonlyArray<readonly [string, number]>;

/** What any drink, plain or decorated, can tell the machine. */
interface Beverage {
  name(): string;
  price(): number;
  needs(): Needs;
}

class BaseDrink implements Beverage {
  constructor(private readonly drinkName: string, private readonly cost: number, private readonly recipe: Needs) {}
  name(): string {
    return this.drinkName;
  }
  price(): number {
    return this.cost;
  }
  needs(): Needs {
    return this.recipe;
  }
}

/** Decorator: wraps a beverage and adds a price and ingredients. Add-ons stack. */
abstract class AddOn implements Beverage {
  constructor(protected readonly inner: Beverage) {}
  name(): string {
    return `${this.inner.name()} + ${this.label()}`;
  }
  price(): number {
    return this.inner.price() + this.extraPrice();
  }
  needs(): Needs {
    const [ing, units] = this.extra();
    const merged = new Map(this.inner.needs());
    merged.set(ing, (merged.get(ing) ?? 0) + units);
    return [...merged.entries()];
  }
  protected abstract label(): string;
  protected abstract extraPrice(): number;
  protected abstract extra(): readonly [string, number];
}

class ExtraShot extends AddOn {
  protected override label(): string {
    return 'extra shot';
  }
  protected override extraPrice(): number {
    return 30;
  }
  protected override extra(): readonly [string, number] {
    return ['coffee', 1];
  }
}

class Sugar extends AddOn {
  protected override label(): string {
    return 'sugar';
  }
  protected override extraPrice(): number {
    return 0;
  }
  protected override extra(): readonly [string, number] {
    return ['sugar', 1];
  }
}

class ExtraMilk extends AddOn {
  protected override label(): string {
    return 'extra milk';
  }
  protected override extraPrice(): number {
    return 20;
  }
  protected override extra(): readonly [string, number] {
    return ['milk', 1];
  }
}

/** Factory: builds a drink from the menu and wraps the requested add-ons in order. */
class Menu {
  private readonly drinks = new Map<string, () => Beverage>([
    ['espresso', () => new BaseDrink('espresso', 100, [['coffee', 1], ['water', 1]])],
    ['latte', () => new BaseDrink('latte', 150, [['coffee', 1], ['water', 1], ['milk', 2]])],
    ['cappuccino', () => new BaseDrink('cappuccino', 140, [['coffee', 1], ['water', 1], ['milk', 1]])],
  ]);
  private readonly addons = new Map<string, (b: Beverage) => Beverage>([
    ['extra-shot', (b) => new ExtraShot(b)],
    ['sugar', (b) => new Sugar(b)],
    ['extra-milk', (b) => new ExtraMilk(b)],
  ]);
  build(drink: string, addons: ReadonlyArray<string>): Beverage {
    const make = this.drinks.get(drink);
    if (make === undefined) throw new Error(`Unknown drink ${drink}`);
    return addons.reduce((b, a) => {
      const wrap = this.addons.get(a);
      if (wrap === undefined) throw new Error(`Unknown add-on ${a}`);
      return wrap(b);
    }, make());
  }
}

interface StockListener {
  onLevel(ingredient: string, units: number): string | null;
  onRefill(ingredient: string, units: number): void;
}

/** Alerts once when an ingredient drops below 2 units; refilling re-arms it. */
class LowIngredientAlert implements StockListener {
  private readonly alerted = new Set<string>();
  onLevel(ingredient: string, units: number): string | null {
    if (units >= 2 || this.alerted.has(ingredient)) return null;
    this.alerted.add(ingredient);
    return `${ingredient} ${String(units)} left`;
  }
  /** A refill to 2 or more re-arms the warning; a refill that is still low does not warn by itself. */
  onRefill(ingredient: string, units: number): void {
    if (units >= 2) this.alerted.delete(ingredient);
  }
}

class IngredientStore {
  private readonly units = new Map<string, number>();
  have(ing: string): number {
    return this.units.get(ing) ?? 0;
  }
  add(ing: string, n: number): void {
    this.units.set(ing, this.have(ing) + n);
  }
  take(needs: Needs): void {
    for (const [ing, n] of needs) this.units.set(ing, this.have(ing) - n);
  }
  names(): string[] {
    return [...this.units.keys()].sort();
  }
}

class CoffeeMachine {
  private readonly store = new IngredientStore();
  constructor(private readonly menu: Menu, private readonly listeners: ReadonlyArray<StockListener>) {}

  refill(ing: string, units: number): string {
    if (!Number.isInteger(units) || units < 1) throw new Error('Refill must be a positive whole number');
    this.store.add(ing, units);
    for (const l of this.listeners) l.onRefill(ing, this.store.have(ing));
    return `${ing}: ${String(this.store.have(ing))}`;
  }

  order(drink: string, addons: ReadonlyArray<string>, paid: number): string {
    if (!Number.isInteger(paid) || paid < 0) throw new Error('Payment must be a whole number of at least 0');
    const b = this.menu.build(drink, addons);
    if (paid < b.price()) return `refused: ${b.name()} costs ${String(b.price())}; ${String(paid)} returned`;
    // Check every ingredient before touching any: a drink is made completely or not at all.
    for (const [ing, n] of b.needs()) {
      if (this.store.have(ing) < n) return `refused: not enough ${ing} for ${drink} (needs ${String(n)}, has ${String(this.store.have(ing))}); ${String(paid)} returned`;
    }
    this.store.take(b.needs());
    const low = b
      .needs()
      .map(([ing]) => ing)
      .sort()
      .flatMap((ing) => this.listeners.map((l) => l.onLevel(ing, this.store.have(ing))))
      .filter((x): x is string => x !== null);
    const head = `${b.name()}: ${String(b.price())}, paid ${String(paid)}, change ${String(paid - b.price())}`;
    return low.length === 0 ? head : `${head} | low: ${low.join(', ')}`;
  }

  stock(): string {
    const names = this.store.names();
    return names.length === 0 ? 'empty' : names.map((n) => `${n} ${String(this.store.have(n))}`).join(', ');
  }
}

function simulate(ops: ReadonlyArray<CoffeeOp>): string[] {
  const m = new CoffeeMachine(new Menu(), [new LowIngredientAlert()]);
  return ops.map((o) => {
    switch (o.op) {
      case 'refill':
        return m.refill(o.ingredient, o.units);
      case 'order':
        return m.order(o.drink, o.addons, o.paid);
      case 'stock':
        return m.stock();
    }
  });
}

const source = { number: 37, title: 'Coffee Vending Machine', level: 'Easy', origin: 'added-from-public-list' } as const;
const refill = (ingredient: string, units: number): CoffeeOp => ({ op: 'refill', ingredient, units });
const order = (drink: string, addons: string[], paid: number): CoffeeOp => ({ op: 'order', drink, addons, paid });

export const l37: LldProblem<ReadonlyArray<CoffeeOp>, string[]> = {
  id: 'lld-37',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — coffee vending machine', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/coffee-vending-machine.md' },
    { label: 'cses-analyses LLD notes — coffee vending machine', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/coffee-vending-machine' },
  ]),
  statement:
    'Design a coffee machine: drinks (espresso, latte, cappuccino) are made from recipes of ingredient units, and add-ons (extra shot, sugar, extra milk) can be stacked, each changing the price and the ingredients. The machine takes payment, refuses (returning the money) when payment is short or an ingredient is missing, gives change, and warns once when an ingredient runs low.',
  functional: ['Build a drink with any number of add-ons.', 'Refuse short payment or missing ingredients and return the money.', 'Make the drink all-or-nothing and give change.', 'Warn once when an ingredient falls below 2; refill re-arms the warning.', 'Show stock.'],
  nonFunctional: ['A new add-on is one class.', 'Ingredients never go negative.', 'Integer money.'],
  clarifying: [
    { question: 'Can add-ons repeat?', assumption: 'Yes; two extra shots add two units and 60.' },
    { question: 'Which check comes first?', assumption: 'Price, then ingredients.' },
    { question: 'Do warnings repeat every cup?', assumption: 'No, once until refilled to 2 or more.' },
  ],
  entities: [
    { name: 'CoffeeMachine', responsibility: 'Facade: payment, checks, dispensing, alerts.' },
    { name: 'Beverage', responsibility: 'Name, price and needed ingredients.' },
    { name: 'BaseDrink', responsibility: 'A menu drink from its recipe.' },
    { name: 'AddOn', responsibility: 'Decorator adding price and one ingredient.' },
    { name: 'ExtraShot', responsibility: '+1 coffee, +30.' },
    { name: 'Sugar', responsibility: '+1 sugar, free.' },
    { name: 'ExtraMilk', responsibility: '+1 milk, +20.' },
    { name: 'Menu', responsibility: 'Builds drinks and wraps add-ons.' },
    { name: 'IngredientStore', responsibility: 'Units per ingredient.' },
    { name: 'StockListener', responsibility: 'Reacts to ingredient levels.' },
    { name: 'LowIngredientAlert', responsibility: 'Once-per-low-period warning.' },
  ],
  relationships: [
    { from: 'BaseDrink', to: 'Beverage', kind: 'realization', multiplicity: '', why: 'A plain drink is a beverage.' },
    { from: 'AddOn', to: 'Beverage', kind: 'realization', multiplicity: '', why: 'A decorated drink is still a beverage.' },
    { from: 'AddOn', to: 'Beverage', kind: 'association', multiplicity: '1 → 1 (wrapped)', why: 'The decorator wraps another beverage.' },
    { from: 'ExtraShot', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
    { from: 'Sugar', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
    { from: 'ExtraMilk', to: 'AddOn', kind: 'inheritance', multiplicity: '', why: 'One add-on.' },
    { from: 'CoffeeMachine', to: 'Menu', kind: 'association', multiplicity: '1 → 1', why: 'Builds orders.' },
    { from: 'CoffeeMachine', to: 'IngredientStore', kind: 'composition', multiplicity: '1 → 1', why: 'The machine’s hoppers.' },
    { from: 'CoffeeMachine', to: 'StockListener', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Told after changes.' },
    { from: 'LowIngredientAlert', to: 'StockListener', kind: 'realization', multiplicity: '', why: 'One stock reaction.' },
  ],
  model: {
    types: [
      t('cm', 'CoffeeMachine', 'class', ['refill:vending', 'order:vending', 'stock:vending'], [['menu', 'menu'], ['store', 'store'], ['listeners', 'lis']]),
      t('bev', 'Beverage', 'interface', ['name:drink', 'price:drink', 'needs:drink']),
      t('base', 'BaseDrink', 'class', ['name:drink', 'price:drink', 'needs:drink'], [], ['bev']),
      t('add', 'AddOn', 'abstract', ['name:drink', 'price:drink', 'needs:drink'], [['inner', 'bev']], ['bev']),
      t('shot', 'ExtraShot', 'class', ['-extra:drink'], [], ['add']),
      t('sugar', 'Sugar', 'class', ['-extra:drink'], [], ['add']),
      t('milk', 'ExtraMilk', 'class', ['-extra:drink'], [], ['add']),
      t('menu', 'Menu', 'class', ['build:creation']),
      t('store', 'IngredientStore', 'class', ['have:stock', 'add:stock', 'take:stock']),
      t('lis', 'StockListener', 'interface', ['onLevel:alerting', 'onRefill:alerting']),
      t('low', 'LowIngredientAlert', 'class', ['onLevel:alerting', 'onRefill:alerting'], [], ['lis']),
    ],
  },
  patterns: [
    { name: 'Decorator', where: 'AddOn and its subclasses', why: 'Add-ons combine freely and stack; a subclass per combination would explode.' },
    { name: 'Factory', where: 'Menu.build', why: 'One place turns names into decorated beverages.' },
    { name: 'Observer', where: 'StockListener', why: 'Warnings (and later, telemetry) react to levels without changing the dispensing code.' },
  ],
  simulate,
  code: [
    { src: 'return `${this.inner.name()} + ${this.label()}`;', what: 'Decorated names compose.', why: 'The receipt shows exactly what was made.', how: 'Each wrapper adds its label.' },
    { src: "merged.set(ing, (merged.get(ing) ?? 0) + units);", what: 'Ingredients add up through the wrappers.', why: 'Two shots need two coffee units.', how: 'A merged copy; the inner recipe is untouched.' },
    { src: 'if (units >= 2 || this.alerted.has(ingredient)) return null;', what: 'No repeated warnings.', why: 'Operators ignore spam.', how: 'Re-armed by a refill to 2 or more.' },
    { src: '// Check every ingredient before touching any: a drink is made completely or not at all.', what: 'All-or-nothing.', why: 'A half-made latte wastes stock and money.', how: 'take() only after all checks pass.' },
    { src: 'this.store.take(b.needs());', what: 'Use the ingredients.', why: 'Only now is the drink certain to be made.', how: 'Then listeners see the new levels.' },
  ],
  sample: [refill('coffee', 2), refill('water', 2), order('espresso', [], 100)],
  cases: [
    {
      name: 'decorated drinks, change, low warning',
      kind: 'example',
      input: [refill('coffee', 5), refill('water', 5), refill('milk', 4), refill('sugar', 2), order('latte', ['extra-shot'], 200), order('espresso', ['sugar', 'sugar'], 100), { op: 'stock' }],
      expected: ['coffee: 5', 'water: 5', 'milk: 4', 'sugar: 2', 'latte + extra shot: 180, paid 200, change 20', 'espresso + sugar + sugar: 100, paid 100, change 0 | low: sugar 0 left', 'coffee 2, milk 2, sugar 0, water 3'],
      why: 'Latte 150 + shot 30; the second order uses both sugars.',
    },
    {
      name: 'stacked shots, warnings once, refill re-arms',
      kind: 'edge',
      input: [refill('coffee', 3), refill('water', 2), refill('milk', 2), order('cappuccino', ['extra-shot', 'extra-shot'], 200), order('espresso', [], 100), refill('coffee', 2), order('espresso', [], 120)],
      expected: [
        'coffee: 3',
        'water: 2',
        'milk: 2',
        'cappuccino + extra shot + extra shot: 200, paid 200, change 0 | low: coffee 0 left, milk 1 left, water 1 left',
        'refused: not enough coffee for espresso (needs 1, has 0); 100 returned',
        'coffee: 2',
        'espresso: 100, paid 120, change 20 | low: coffee 1 left',
      ],
      why: 'Water was already reported at 1, so dropping to 0 adds no new warning; coffee was refilled to 2, so its warning fires again.',
    },
    {
      name: 'short payment and missing ingredient return the money',
      kind: 'failure',
      input: [refill('coffee', 1), refill('water', 1), order('latte', [], 100), order('latte', [], 150), order('espresso', [], 100)],
      expected: ['coffee: 1', 'water: 1', 'refused: latte costs 150; 100 returned', 'refused: not enough milk for latte (needs 2, has 0); 150 returned', 'espresso: 100, paid 100, change 0 | low: coffee 0 left, water 0 left'],
      why: 'Refusals change no stock; the espresso uses the last units.',
    },
  ],
  invalid: [
    { name: 'unknown drink', input: [order('mocha', [], 200)], error: 'Unknown drink', why: 'Not on the menu.' },
    { name: 'unknown add-on', input: [order('latte', ['whip'], 200)], error: 'Unknown add-on', why: 'Not offered.' },
    { name: 'zero refill', input: [refill('milk', 0)], error: 'positive whole number', why: 'Nothing to add.' },
  ],
  edgeCases: ['Exact payment (change 0).', 'An add-on that needs an ingredient the base drink does not use.', 'Refill while the warning is active.', 'Ordering with no add-ons.'],
  extensions: ['Coins and notes with limited change stock.', 'Size multipliers (small/large) as another decorator.', 'Cleaning cycle every N drinks.', 'Recipes loaded from configuration.'],
  alternatives: [
    { name: 'Boolean flags on one Drink class', tradeoff: 'Simple; cannot stack the same add-on and every new add-on edits the class.' },
    { name: 'A builder with a list of extras', tradeoff: 'Also flexible; the decorator keeps each add-on’s logic in its own class.' },
  ],
  tradeoffs: [
    { decision: 'Composition', chose: 'Decorator', gaveUp: 'Easy inspection of “which add-ons are on this drink”.' },
    { decision: 'Warnings', chose: 'Once per low period', gaveUp: 'Reminders on every drink.' },
  ],
  hints: ['How would you price a latte with two extra shots and sugar without a class for that combination?', 'What must be checked before any ingredient is used?', 'Beverage interface, base drinks, add-on decorators that wrap and add, a menu factory, and a store with a low-level observer.'],
  rubric: [
    { dimension: 'Composition', weak: 'Subclass per combination.', solid: 'Flags.', strong: 'Stackable decorators affecting price, name and ingredients.' },
    { dimension: 'Correctness', weak: 'Partial dispense.', solid: 'Checks.', strong: 'Price then ingredients, all-or-nothing, money returned.' },
    { dimension: 'Alerts', weak: 'None.', solid: 'Every time.', strong: 'Once per low period with re-arm.' },
    { dimension: 'Extensibility', weak: 'Menu hard-coded in the machine.', solid: 'Menu object.', strong: 'Menu factory and add-on registry.' },
  ],
  requirementChanges: [
    { change: 'Add a large size costing 1.5×.', impact: 'A multiplier on price and ingredients.', response: 'A LargeSize decorator scaling inner price and needs.' },
    { change: 'Oat milk instead of milk.', impact: 'Replacement, not addition.', response: 'A SwapIngredient decorator that renames milk to oat in needs().' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Cappuccino + extra milk + extra shot. Price and milk units?', options: ['190 and 2', '170 and 1', '190 and 1'], answer: 0, why: '140 + 20 + 30; milk 1 + 1.' },
    { competency: 'conceptual', prompt: 'Why is AddOn itself a Beverage?', answer: 'So it can wrap any beverage, including another add-on, and the machine treats the result like any drink.', why: 'That is what lets decorators stack.' },
  ],
};
