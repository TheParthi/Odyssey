import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t1.topping_name || ',' || t2.topping_name || ',' || t3.topping_name as pizza,
       round(t1.cost + t2.cost + t3.cost, 2) as total_cost
from toppings t1
join toppings t2 on t2.topping_name > t1.topping_name
join toppings t3 on t3.topping_name > t2.topping_name
order by total_cost desc, pizza;`;

export const threeToppingPizzaCosts: SqlProblemDef = {
  id: 'three-topping-pizza-costs',
  title: 'Cost of every three-topping pizza',
  catalogueIds: ['lc3050'],
  interpreted: false,
  area: 12,
  concepts: ['a triple self-join builds combinations', 'strict < on names removes repeats and reorderings', 'string concatenation with ||', 'two-key sort with a text tie-break'],
  tables: [
    {
      name: 'toppings',
      meaning: 'Toppings a pizzeria offers and what each adds to the price.',
      columns: [
        { name: 'topping_name', type: 'text', primaryKey: true, meaning: 'Name of the topping.' },
        { name: 'cost', type: 'numeric(5,2)', meaning: 'Price of the topping, in dollars with cents.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five toppings give ten different three-topping pizzas, from Mushroom, Olive and Paneer at 4.25 down to Basil, Jalapeno and Olive at 2.15.',
      rows: {
        toppings: [
          ['Paneer', 2.1],
          ['Basil', 0.5],
          ['Mushroom', 1.25],
          ['Jalapeno', 0.75],
          ['Olive', 0.9],
        ],
      },
    },
    {
      id: 'equal-totals',
      name: 'Pizzas that cost the same',
      why: 'Corn and Feta both cost 1.00, so two pizzas total 3.00 and must be ordered by their text: Corn,Garlic,Ham before Feta,Garlic,Ham.',
      rows: {
        toppings: [
          ['Ham', 1.5],
          ['Feta', 1.0],
          ['Garlic', 0.5],
          ['Corn', 1.0],
        ],
      },
    },
    {
      id: 'too-few-toppings',
      name: 'Only two toppings',
      why: 'A pizza needs three different toppings; with only two on offer there is no combination and the answer is empty.',
      rows: {
        toppings: [
          ['Tomato', 0.6],
          ['Spinach', 0.8],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['pizza', 'total_cost'],
      rows: [['Mushroom,Olive,Paneer', '4.25'], ['Jalapeno,Mushroom,Paneer', '4.10'], ['Basil,Mushroom,Paneer', '3.85'], ['Jalapeno,Olive,Paneer', '3.75'], ['Basil,Olive,Paneer', '3.50'], ['Basil,Jalapeno,Paneer', '3.35'], ['Jalapeno,Mushroom,Olive', '2.90'], ['Basil,Mushroom,Olive', '2.65'], ['Basil,Jalapeno,Mushroom', '2.50'], ['Basil,Jalapeno,Olive', '2.15']],
    },
    'equal-totals': {
      columns: ['pizza', 'total_cost'],
      rows: [['Corn,Feta,Ham', '3.50'], ['Corn,Garlic,Ham', '3.00'], ['Feta,Garlic,Ham', '3.00'], ['Corn,Feta,Garlic', '2.50']],
    },
    'too-few-toppings': {
      columns: ['pizza', 'total_cost'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Writes the three topping names, comma-separated, as the pizza’s name.',
      why: 'Each combination is shown as one text, its toppings in alphabetical order with commas and no spaces.',
      how: "Mushroom, Olive and Paneer become 'Mushroom,Olive,Paneer'; the joins guarantee the alphabetical order.",
      alternatives: "concat_ws(',', t1.topping_name, t2.topping_name, t3.topping_name) gives the same text.",
      tradeoff: '|| is short; concat_ws writes the separator once and skips NULLs.',
      when: 'Building a display label from several columns.',
    },
    {
      line: 2,
      what: 'Adds the three prices and rounds the total to two decimals.',
      why: 'The question asks for the total cost of each pizza with two decimal places.',
      how: '1.25 + 0.90 + 2.10 = 4.25 for Mushroom,Olive,Paneer.',
      alternatives: 'Leaving out round() gives the same values here, because every cost already has two decimals.',
      tradeoff: 'Rounding costs nothing and keeps the answer right if costs ever carry more decimals.',
      when: 'Money totals that must be shown to the cent.',
    },
    {
      line: 3,
      what: 'Reads the toppings once as t1, the first topping of each pizza.',
      why: 'A combination of three needs three copies of the same table.',
      how: 'Each of the five sample toppings is tried as the first one.',
      alternatives: 'A recursive CTE could build combinations of any size, not just three.',
      tradeoff: 'Three explicit copies are simple when the size is fixed.',
      when: 'Combinations of a fixed, small size.',
    },
    {
      line: 4,
      what: 'Pairs each first topping with every topping that sorts after it.',
      why: 'Strict > stops a topping pairing with itself and stops the same pair appearing in both orders.',
      how: 'Basil pairs with Jalapeno, Mushroom, Olive and Paneer; Paneer pairs with nothing.',
      alternatives: '<> would allow both Basil,Olive and Olive,Basil, repeating every pizza.',
      tradeoff: 'Ordering by name is a cheap way to keep exactly one copy of each set.',
      when: 'Unordered pairs or triples from one table.',
    },
    {
      line: 5,
      what: 'Adds a third topping that sorts after the second.',
      why: 'The chain t1 < t2 < t3 lists each set of three exactly once, already alphabetical.',
      how: 'Basil, Jalapeno then Mushroom, Olive or Paneer; ten triples in total from five toppings.',
      alternatives: 'Joining on t3 > t1 alone would allow t3 to come before t2 and create duplicates.',
      tradeoff: 'Ten rows from five toppings; the row count grows as n³/6.',
      when: 'Extending pairs to triples.',
    },
    {
      line: 6,
      what: 'Sorts by total, most expensive first, then by the pizza text, and ends the statement.',
      why: 'The question orders by total cost descending and breaks ties alphabetically.',
      how: 'In equal-totals both 3.00 pizzas are listed, Corn,Garlic,Ham first.',
      alternatives: 'order by 2 desc, 1 uses column positions instead of names.',
      tradeoff: 'Both keys are needed, because equal totals are common.',
      when: 'Price lists with a stable tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'concat_ws for the name',
      sql: `select concat_ws(',', t1.topping_name, t2.topping_name, t3.topping_name) as pizza,
       round(t1.cost + t2.cost + t3.cost, 2) as total_cost
from toppings t1
join toppings t2 on t2.topping_name > t1.topping_name
join toppings t3 on t3.topping_name > t2.topping_name
order by total_cost desc, pizza;`,
      verdict: 'equivalent',
      explanation: 'concat_ws puts the separator between each pair of names, producing the same text.',
      readability: 'The separator is written once.',
      performance: 'The same.',
      prefer: 'Either; concat_ws is handy with many parts.',
    },
    {
      name: 'Allowing a topping twice',
      sql: `select t1.topping_name || ',' || t2.topping_name || ',' || t3.topping_name as pizza,
       round(t1.cost + t2.cost + t3.cost, 2) as total_cost
from toppings t1
join toppings t2 on t2.topping_name >= t1.topping_name
join toppings t3 on t3.topping_name >= t2.topping_name
order by total_cost desc, pizza;`,
      verdict: 'differs',
      differsOn: ['sample', 'equal-totals', 'too-few-toppings'],
      explanation: '>= lets a topping repeat, adding pizzas such as Paneer,Paneer,Paneer that are not three different toppings.',
      readability: 'Differs by one character.',
      performance: 'More rows.',
      prefer: 'The reference: the toppings must be different.',
    },
  ],
  debugging: [
    {
      name: 'Not equal instead of less than',
      sql: `select t1.topping_name || ',' || t2.topping_name || ',' || t3.topping_name as pizza,
       round(t1.cost + t2.cost + t3.cost, 2) as total_cost
from toppings t1
join toppings t2 on t2.topping_name <> t1.topping_name
join toppings t3 on t3.topping_name <> t2.topping_name and t3.topping_name <> t1.topping_name
order by total_cost desc, pizza;`,
      errorPattern: null,
      differsOn: ['sample', 'equal-totals'],
      what: 'No error, but every pizza appears six times in different orders.',
      where: 'The `<>` join conditions.',
      why: '<> only forbids repeats; it still allows Olive,Basil,Paneer as well as Basil,Olive,Paneer.',
      diagnose: 'The row count is six times too large and names are not alphabetical.',
      fix: 'Use strict > (or <) between consecutive copies.',
      prevent: 'For unordered sets, impose an order on the members.',
    },
    {
      name: 'Comma in double quotes',
      sql: `select t1.topping_name || "," || t2.topping_name || "," || t3.topping_name as pizza,
       round(t1.cost + t2.cost + t3.cost, 2) as total_cost
from toppings t1
join toppings t2 on t2.topping_name > t1.topping_name
join toppings t3 on t3.topping_name > t2.topping_name
order by total_cost desc, pizza;`,
      errorPattern: 'column "," does not exist',
      what: 'PostgreSQL reports a missing column called ",".',
      where: 'The double-quoted "," separators.',
      why: 'Double quotes name identifiers in PostgreSQL; MySQL lets them hold text, PostgreSQL does not.',
      diagnose: 'The message quotes the separator as a column name.',
      fix: "Use single quotes: ','.",
      prevent: 'Single quotes for every text value.',
    },
  ],
  experiments: [
    {
      name: 'Add a sixth topping',
      hypothesis: 'A new topping adds the pizzas that include it: C(5,2) = 10 more rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into toppings (topping_name, cost) values ('Corn', 0.65)"],
      changesResult: true,
      why: 'Corn can join any two of the other five toppings, so 20 pizzas instead of 10.',
      conclusion: 'The answer grows as n choose 3, which is why the strict order matters on large menus.',
    },
    {
      name: 'Drop round()',
      hypothesis: 'Costs already have two decimals, so rounding the sum changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('round(t1.cost + t2.cost + t3.cost, 2)', 't1.cost + t2.cost + t3.cost'),
      changesResult: false,
      why: 'Adding numeric(5,2) values gives a numeric with two decimals already.',
      conclusion: 'ROUND protects against costs with more decimals; here it is a safety net.',
    },
  ],
  teaching: {
    scenario: 'A pizzeria wants a menu board listing every pizza that can be made from exactly three different toppings, with its price, most expensive first.',
    statement: 'Return pizza, the names of three different toppings in alphabetical order joined by commas with no spaces, and total_cost, the sum of their costs rounded to 2 decimals, for every such combination. Order by total_cost descending, then pizza ascending.',
    objective: 'Build combinations with a triple self-join and a strict order on the key, and sort with a tie-break.',
    assumptions: ['Topping names are unique and all start with a capital letter, so alphabetical order is unambiguous.', 'Each topping appears at most once on a pizza.', 'The order of toppings inside the name is alphabetical.'],
    intuition: 'Choosing three different toppings without caring about order is the same as choosing them already sorted: first < second < third.',
    construction: ['Read toppings three times as t1, t2 and t3.', 'Join t2 on a name greater than t1, and t3 on a name greater than t2.', 'Concatenate the names with commas and add the costs.', 'Round and sort by cost descending, then name.'],
    processing: 'FROM t1 → JOIN t2 (t2 > t1) → JOIN t3 (t3 > t2) → SELECT name and rounded sum → ORDER BY total desc, pizza.',
    complexity: 'n choose 3 output rows, about n³/6: fine for a menu, explosive for thousands of items.',
    mistakes: ['Using <> and getting every order of the same pizza.', 'Using >= and allowing a topping twice.', 'Double-quoting the comma separator.'],
    hints: ['How many ways can Basil, Olive and Paneer be ordered? Which one do you keep?', 'What should t2 be compared with, and what should t3 be compared with?', 'What happens to two pizzas with the same price?'],
    edgeCases: ['Fewer than three toppings: empty.', 'Equal totals ordered by name.', 'Costs with cents that must stay exact.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument; cost is numeric here, so it works directly (a float would need ::numeric).', 'MySQL uses CONCAT for text; PostgreSQL has CONCAT too, plus the standard || operator.', 'Double quotes are identifiers in PostgreSQL, not text.'],
    practice: 'List every two-topping pizza that costs under 2.00 instead.',
  },
};
