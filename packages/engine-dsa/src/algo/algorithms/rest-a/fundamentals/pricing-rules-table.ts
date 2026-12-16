import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

type Rule = 'regular' | 'half' | 'bogo' | 'bulk';

interface Item {
  readonly rule: Rule;
  readonly price: number;
  readonly qty: number;
}

interface In {
  readonly items: Item[];
}

const TITLE = 'Pricing Rules Table (Odyssey original)';
const MAX_ITEMS = 8;
const MAX_PRICE = 1000;
const MAX_QTY = 20;
const RULES: ReadonlyArray<Rule> = ['regular', 'half', 'bogo', 'bulk'];

const source: SourceCredit = {
  credit: '"Pricing Rules Table" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Design Principles)" row (t1056), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Design Principles)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-design-principles', relation: 'related' }],
  opened: false,
};

/** What one line costs under its rule (the oracle's own arithmetic). */
function costOf(it: Item): number {
  switch (it.rule) {
    case 'regular':
      return it.price * it.qty;
    case 'half':
      return Math.floor((it.price * it.qty) / 2);
    case 'bogo':
      return it.price * Math.ceil(it.qty / 2);
    case 'bulk':
      return it.qty >= 10 ? Math.floor((it.price * it.qty * 9) / 10) : it.price * it.qty;
  }
}

const header = solveNote(
  'returns the total price of a cart in which every line is priced by its own named rule',
  'items, the cart lines, each with a rule name, a unit price and a quantity',
  'The interesting part is where the pricing rules live, not the arithmetic, which is the same in both versions.',
  'Checkout, tax, shipping or discount code where new rules keep arriving.',
);

/** One row per cart line: rule, price, quantity, and the line cost once it has been priced. */
function picture(v: Vars, input: In): Viz {
  const k = typeof v['k'] === 'number' ? v['k'] : input.items.length;
  const rows = input.items.map((it, j) => [it.rule, S(it.price), S(it.qty), j < k ? S(costOf(it)) : '']);
  return gridViz(rows, {
    rowLabels: input.items.map((_, j) => `line ${S(j)}`),
    colLabels: ['rule', 'price', 'qty', 'cost'],
    tones: rows.map((_, j) => (j === k ? ['on', 'on', 'on', 'muted'] : j < k ? ['plain', 'plain', 'plain', 'done'] : ['plain', 'plain', 'plain', 'muted'])),
    current: k < rows.length ? [k, 0] : null,
    depsLabel: `cart lines; running total ${typeof v['total'] === 'number' ? S(v['total']) : '0'}`,
  });
}

export const pricingRulesTable = problem<In, number>({
  id: 'pricing-rules-table',
  title: TITLE,
  source,
  family: 'math',
  catalogueIds: ['t1056'],
  fields: [{ name: 'items', label: 'Cart lines', hint: `1 to ${S(MAX_ITEMS)} lines, each "rule price qty". Rules: regular, half, bogo, bulk.`, multiline: true }],
  limits: `1–${S(MAX_ITEMS)} cart lines; price 1–${S(MAX_PRICE)}; quantity 1–${S(MAX_QTY)}; rule one of regular, half, bogo, bulk. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const lines = (raw['items'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('items', 'Enter at least one cart line, such as "regular 40 3".');
    if (lines.length > MAX_ITEMS) return err('items', `${S(lines.length)} lines is over the limit of ${S(MAX_ITEMS)}.`);
    const items: Item[] = [];
    for (const [j, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/);
      const rule = (parts[0] ?? '').toLowerCase();
      if (parts.length !== 3 || !RULES.includes(rule as Rule)) return err('items', `Line ${S(j + 1)} ("${line}") should be "rule price qty" with rule regular, half, bogo or bulk.`);
      const [p, q] = [parts[1] ?? '', parts[2] ?? ''];
      if (!/^\d+$/.test(p) || Number(p) < 1 || Number(p) > MAX_PRICE) return err('items', `Line ${S(j + 1)}: the price must be a whole number from 1 to ${S(MAX_PRICE)}.`);
      if (!/^\d+$/.test(q) || Number(q) < 1 || Number(q) > MAX_QTY) return err('items', `Line ${S(j + 1)}: the quantity must be a whole number from 1 to ${S(MAX_QTY)}.`);
      items.push({ rule: rule as Rule, price: Number(p), qty: Number(q) });
    }
    return { ok: true, input: { items } };
  },
  oracle({ items }) {
    return items.reduce((sum, it) => sum + costOf(it), 0);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'One function that knows every rule (an if / else-if chain)',
    idea: 'Loop over the cart and decide each line\'s cost with a chain of if / else-if checks on the rule name. It gives the right total, but every pricing rule lives inside the same loop: adding a fifth rule means editing this function, and a mistake there can break the other four. The design principles it breaks are single responsibility (the loop both walks the cart and knows every rule) and open/closed (it is not closed to change when rules are added).',
    watch: ['k', 'cost', 'total'],
    listing: `function solve({ items }) {
  let total = 0;
  for (let k = 0; k < items.length; k++) {
    const item = items[k];
    let cost = 0;
    if (item.rule === 'regular') {
      cost = item.price * item.qty;
    } else if (item.rule === 'half') {
      cost = Math.floor(item.price * item.qty / 2);
    } else if (item.rule === 'bogo') {
      cost = item.price * Math.ceil(item.qty / 2);
    } else {
      cost = item.qty >= 10 ? Math.floor(item.price * item.qty * 9 / 10) : item.price * item.qty;
    }
    total += cost;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the cart total at 0.', 'No line has been priced yet.', 'total grows by one line cost per pass.', 'Summing a list of costs at the end would also work.', 'A running total over a list.'),
      N(3, 'Visits every cart line by its index k.', 'Each line is priced once, in order.', 'k runs from 0 to the last index.', 'A for...of loop would do; the index is kept for the picture.', 'A forward pass over a list.'),
      N(4, 'Takes the cart line at index k.', 'Its rule, price and quantity decide its cost.', 'item is a reference to the line; nothing is copied.', 'Destructuring { rule, price, qty } here is the same.', 'Reading the current element.'),
      N(5, 'Starts this line\'s cost at 0.', 'The branch below fills it in.', 'cost is declared fresh for every line.', 'Assigning inside each branch without a starting value also works.', 'A per-iteration result variable.'),
      N(6, 'Checks whether the line uses the regular rule.', 'Each rule needs different arithmetic, so the loop must find out which rule applies.', 'Compares the rule name with "regular".', 'A switch on the rule name is the same design with different syntax.', 'Manual dispatch on a type tag.'),
      N(7, 'Regular price: unit price times quantity.', 'No discount applies.', 'A plain multiplication.', 'This arithmetic would read better inside its own named function.', 'The default pricing case.'),
      N(8, 'Checks for the half-price rule when the line was not regular.', 'The next rule in the chain gets its turn.', 'Reached only when the earlier check failed.', 'Every added rule makes this chain one link longer.', 'Growing an if / else-if chain.'),
      N(9, 'Half price: half of price times quantity, rounded down to whole money units.', 'Prices are whole numbers, so the halving drops any half unit.', 'Math.floor after dividing by 2.', 'Rounding to nearest instead would be a different rule.', 'Integer money arithmetic.'),
      N(10, 'Checks for the buy-one-get-one rule.', 'Another rule, another branch in the same function.', 'Reached only when the line is neither regular nor half.', 'A lookup table would replace this whole chain with one line.', 'Growing an if / else-if chain.'),
      N(11, 'Buy one, get one free: pay for half the units, rounding up.', 'Out of every two units one is free; an odd last unit is paid.', 'Math.ceil(qty / 2) units at the full price.', 'Math.floor would make the odd unit free, which is not the rule.', 'Pricing pairs of items.'),
      N(13, 'Bulk: 10% off, rounded down, when at least 10 units are bought; otherwise full price.', 'This is the only rule left, so the else branch holds it.', 'A conditional expression picks the discounted or full cost.', 'An unknown rule name would silently be priced as bulk here: a hidden risk of the chain.', 'The final default branch of a dispatch.'),
      N(15, 'Adds this line\'s cost to the total.', 'The total is the sum of all line costs.', 'total grows by cost.', 'Collecting costs and summing later is the same.', 'Accumulating per-item results.'),
      N(17, 'Returns the cart total.', 'Every line has been priced and added.', 'A whole number of money units.', 'Returning the line costs too would help a receipt.', 'The result of a pricing pass.'),
    ],
    complexity: { time: 'O(n · r)', space: 'O(1)', reason: 'n cart lines, and each may walk the whole chain of r rule checks before its branch is found; only the total is kept.' },
  },
  optimal: {
    name: 'One small function per rule, chosen through a table (strategy pattern)',
    idea: 'Write each pricing rule as its own small function with the same parameters, put them in a table keyed by rule name, and let the loop look the rule up and call it. Each function has a single responsibility, the loop never changes when a rule is added (open for extension, closed for modification), and the lookup is one step instead of a chain of checks.',
    watch: ['k', 'total'],
    listing: `function solve({ items }) {
  function regular(price, qty) {
    return price * qty;
  }
  function half(price, qty) {
    return Math.floor(price * qty / 2);
  }
  function bogo(price, qty) {
    return price * Math.ceil(qty / 2);
  }
  function bulk(price, qty) {
    return qty >= 10 ? Math.floor(price * qty * 9 / 10) : price * qty;
  }
  const rules = { regular, half, bogo, bulk };
  let total = 0;
  for (let k = 0; k < items.length; k++) {
    const item = items[k];
    const rule = rules[item.rule];
    total += rule(item.price, item.qty);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Enters regular(price, qty), the full-price rule.', 'Each rule is its own function with one job: pricing one line its way.', 'Every rule takes the same two parameters, so any of them can be called the same way.', 'A class per rule with a price() method is the object-oriented form of the same design.', 'The strategy pattern: interchangeable functions behind one signature.'),
      N(3, 'Returns unit price times quantity.', 'No discount applies under the regular rule.', 'A plain multiplication.', 'Nothing else in the program needs to know this formula.', 'A single-responsibility function body.'),
      N(5, 'Enters half(price, qty), the half-price rule.', 'Same signature as the other rules, different arithmetic.', 'Called only for lines whose rule is "half".', 'Writing it as an arrow function in the table is the same thing.', 'One strategy among several.'),
      N(6, 'Returns half of price times quantity, rounded down.', 'Prices are whole money units, so any half unit is dropped.', 'Math.floor after dividing by 2.', 'Rounding to nearest would be a different rule, written as a different function.', 'Integer money arithmetic.'),
      N(8, 'Enters bogo(price, qty), the buy-one-get-one rule.', 'A third interchangeable rule.', 'Called only for lines whose rule is "bogo".', 'Its test can check this function alone, without a cart.', 'One strategy among several.'),
      N(9, 'Returns the price of half the units, rounding the odd unit up.', 'Of every two units one is free; an odd last unit is paid.', 'Math.ceil(qty / 2) units at full price.', 'Math.floor would make the odd unit free.', 'Pricing pairs of items.'),
      N(11, 'Enters bulk(price, qty), the volume-discount rule.', 'The fourth rule, still with the same signature.', 'Called only for lines whose rule is "bulk".', 'A fifth rule would be a fifth function here plus one table entry; the loop stays untouched.', 'Extending behaviour without editing existing code.'),
      N(12, 'Returns 90% of the cost, rounded down, from 10 units on; otherwise the full cost.', 'The discount only starts at the threshold.', 'A conditional expression picks one of the two costs.', 'Passing the threshold in as a parameter would make the rule configurable.', 'A threshold discount.'),
      N(14, 'Builds the table that maps each rule name to its function.', 'The loop finds a rule by name here instead of testing names one by one.', 'Shorthand object syntax: { regular } means { regular: regular }.', 'A Map works the same and also allows non-text keys.', 'A dispatch table (lookup instead of if-chains).'),
      N(15, 'Starts the cart total at 0.', 'No line has been priced yet.', 'total grows by one line cost per pass.', 'Summing with reduce would be the same.', 'A running total over a list.'),
      N(16, 'Visits every cart line by its index k.', 'Each line is priced once, in order.', 'k runs from 0 to the last index.', 'A for...of loop would do; the index is kept for the picture.', 'A forward pass over a list.'),
      N(17, 'Takes the cart line at index k.', 'Its rule name selects the function; its price and quantity are the arguments.', 'item is a reference to the line; nothing is copied.', 'Destructuring the line here is the same.', 'Reading the current element.'),
      N(18, 'Looks up the pricing function for this line\'s rule.', 'One lookup replaces the whole if / else-if chain.', 'rules[item.rule] returns the function stored under that name.', 'An unknown name would give undefined and fail loudly on the next line, instead of being priced wrongly.', 'Choosing behaviour by key at run time.'),
      N(19, 'Calls the chosen rule and adds the line cost to the total.', 'The loop does not know or care which rule it called.', 'rule(price, qty) runs regular, half, bogo or bulk.', 'Passing the whole item would let future rules read more fields.', 'Calling a strategy through a common signature.'),
      N(21, 'Returns the cart total.', 'Every line has been priced and added.', 'A whole number of money units.', 'Returning the line costs too would help a receipt.', 'The result of a pricing pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(r)', reason: 'n cart lines, each with one table lookup and one call; the table holds one entry per rule (r = 4).' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Design Principles)" row, which has no public statement; it is not TakeUForward\'s problem. A shop prices each cart line by a named rule. regular: price × qty. half: half of price × qty, rounded down. bogo (buy one, get one free): price × ⌈qty / 2⌉. bulk: from 10 units on, 90% of price × qty rounded down; below 10 units, full price. Return the total cost of the cart. Write it so that adding a new rule does not require editing the loop that walks the cart.',
    inputFormat: 'items: 1 to 8 lines, each "rule price qty", with rule one of regular, half, bogo, bulk; price 1–1000; qty 1–20.',
    outputFormat: 'One whole number: the total cost of the cart in money units.',
    intuition: 'The cart loop and the pricing formulas change for different reasons, so keep them apart. Give every rule the same shape (price, qty) → cost, store the rules in a table by name, and the loop only has to look up and call.',
    bruteForce: 'An if / else-if chain on the rule name inside the loop: correct, but the loop must be edited for every new rule, and up to r checks run per line.',
    optimal: 'One function per rule in a lookup table; the loop does rules[item.rule](price, qty). O(n) time, and new rules are added without touching the loop.',
    edgeCases: ['bogo with an odd quantity: the last unit is paid, so 3 units cost 2 × price.', 'bulk with exactly 10 units: the discount starts here, not at 11.', 'half with an odd product: 7 × 1 = 7 halves to 3, the half unit is dropped.', 'A cart with one line.'],
    mistakes: ['Rounding the half-price result up instead of down.', 'Starting the bulk discount at qty > 10 instead of qty ≥ 10.', 'Letting an unknown rule fall into the last else branch and be priced silently.', 'Mixing cart walking, pricing and printing in one long function.'],
    hints: ['What do all four rules have in common, in what they take and what they give back?', 'If a fifth rule arrived tomorrow, which lines of your code would you have to change?', 'How can a name such as "bogo" lead straight to the right code without an if?'],
    interview: 'Name the principles: single responsibility (each function prices one way), open/closed (new rules extend the table, the loop is closed to change), and the strategy pattern behind it. Mention that in Java or C++ this is an interface with one class per rule, and that a lookup also makes an unknown rule fail loudly.',
  },
  examples: [
    { name: 'Every rule once', raw: { items: 'regular 40 3\nhalf 25 3\nbogo 30 5\nbulk 10 12' }, why: '120 + 37 + 90 + 108 = 355: half rounds 37.5 down, bogo pays for 3 of 5, bulk takes 10% off 120.' },
    { name: 'Bulk below the threshold', raw: { items: 'bulk 50 9\nregular 1 1' }, why: 'Nine units are one short of the discount, so the bulk line costs the full 450; total 451.' },
    { name: 'One bogo line', raw: { items: 'bogo 999 1' }, why: 'A single unit is never free: ⌈1 / 2⌉ = 1, so the total is 999.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.75 ? 4 : MAX_ITEMS);
    const lines = Array.from({ length: n }, (): string => {
      const rule = RULES[randInt(rand, 0, RULES.length - 1)] ?? 'regular';
      const price = rand() < 0.1 ? MAX_PRICE : randInt(rand, 1, rand() < 0.7 ? 60 : MAX_PRICE);
      const qty = rand() < 0.1 ? MAX_QTY : randInt(rand, 1, rand() < 0.5 ? 12 : MAX_QTY);
      return `${rule} ${S(price)} ${S(qty)}`;
    });
    return { items: lines.join('\n') };
  },
});
