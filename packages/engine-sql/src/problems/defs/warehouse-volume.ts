import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.warehouse, sum(s.units * p.width * p.length * p.height) as volume
from stock s
join products p on p.id = s.product_id
group by s.warehouse
order by s.warehouse;`;

export const warehouseVolume: SqlProblemDef = {
  id: 'warehouse-volume',
  title: 'Space used in each warehouse',
  catalogueIds: ['lc1571'],
  interpreted: true,
  area: 14,
  concepts: ['INNER JOIN', 'arithmetic inside an aggregate', 'SUM of a product', 'rows with no partner'],
  tables: [
    {
      name: 'stock',
      meaning: 'How many units of each product a warehouse holds. Product ids are typed in by hand and are not checked.',
      columns: [
        { name: 'warehouse', type: 'text', meaning: 'Which warehouse.' },
        { name: 'product_id', type: 'integer', meaning: 'Which product — not enforced as a foreign key.' },
        { name: 'units', type: 'integer', meaning: 'How many boxes of it are stored.' },
      ],
    },
    {
      name: 'products',
      meaning: 'The size of one boxed unit of each product, in decimetres.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'name', type: 'text', meaning: 'Product name.' },
        { name: 'width', type: 'integer', meaning: 'Box width.' },
        { name: 'length', type: 'integer', meaning: 'Box length.' },
        { name: 'height', type: 'integer', meaning: 'Box height.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three warehouses holding different mixes of products; Porur lists a product with 0 units, so its volume is 0, not missing.',
      rows: {
        stock: [
          ['Ambattur', 1, 10],
          ['Ambattur', 2, 4],
          ['Guindy', 3, 3],
          ['Guindy', 1, 1],
          ['Porur', 2, 0],
        ],
        products: [
          [1, 'Kettle', 2, 3, 4],
          [2, 'Lamp', 1, 1, 5],
          [3, 'Rug', 10, 2, 1],
        ],
      },
    },
    {
      id: 'unlisted-product',
      name: 'A product id nobody recognises',
      why: 'Stock mentions product 9, which is not in products. The inner join drops those rows, so Guindy — which stocks only product 9 — disappears.',
      rows: {
        stock: [
          ['Ambattur', 9, 5],
          ['Ambattur', 1, 1],
          ['Guindy', 9, 2],
        ],
        products: [[1, 'Kettle', 2, 3, 4]],
      },
    },
    {
      id: 'empty',
      name: 'Nothing in stock',
      why: 'With no stock rows there is nothing to add up and no warehouse to report: the answer is empty.',
      rows: {
        stock: [],
        products: [[1, 'Kettle', 2, 3, 4]],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['warehouse', 'volume'],
      rows: [
        ['Ambattur', 260],
        ['Guindy', 84],
        ['Porur', 0],
      ],
    },
    'unlisted-product': { columns: ['warehouse', 'volume'], rows: [['Ambattur', 24]] },
    empty: { columns: ['warehouse', 'volume'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each warehouse and the total volume of everything it stores.',
      why: 'Space is units × the volume of one unit, added up over every product in the warehouse.',
      how: 'For each joined row PostgreSQL computes units × width × length × height — Ambattur’s kettles: 10 × 2 × 3 × 4 = 240 — and SUM adds those per warehouse: 240 + 20 = 260.',
      alternatives: 'Compute the volume per product first and multiply by units in a second step; the arithmetic is the same.',
      tradeoff: 'One expression inside SUM is compact; a per-row column (see Experiments) is easier to check by hand.',
      when: 'Totals of a quantity that has to be calculated from several columns.',
    },
    {
      line: 2,
      what: 'Reads the stock list, calling it `s`.',
      why: 'Stock says which warehouse holds how many units of what.',
      how: 'Five stock rows in the sample, one per warehouse–product pair.',
      alternatives: 'Starting from products and joining stock gives the same inner-join result.',
      tradeoff: 'For an inner join the order of the tables does not change the answer; start from the one the question is about.',
      when: 'Reading a fact table that points at a reference table.',
    },
    {
      line: 3,
      what: 'Attaches each stock row’s product dimensions.',
      why: 'The size of a unit lives in products, not in stock.',
      how: 'Each stock row matches exactly one product because products.id is a primary key, so the join neither loses nor duplicates rows — unless a product id is unknown, in which case the inner join drops that stock row.',
      alternatives: '`left join products` keeps stock rows with unknown products, with NULL dimensions.',
      tradeoff: 'Inner join quietly ignores bad product ids; LEFT JOIN surfaces them as NULL totals. Which is right depends on whether you want to see bad data.',
      when: 'Looking up attributes of each row in a reference table.',
    },
    {
      line: 4,
      what: 'Makes one group per warehouse.',
      why: 'The total is asked for per warehouse.',
      how: 'Sample: Ambattur (2 rows), Guindy (2 rows), Porur (1 row with 0 units).',
      alternatives: 'Group by warehouse and product to see each product’s share.',
      tradeoff: 'The grouping key sets the grain of the answer: one row per warehouse.',
      when: 'Per-location totals: stock per shop, sales per city.',
    },
    {
      line: 5,
      what: 'Sorts by warehouse name, for readability only, and ends the statement.',
      why: 'A fixed, alphabetical order a reader can scan. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the grouped rows.',
      alternatives: '`order by volume desc` lists the fullest warehouse first.',
      tradeoff: 'Alphabetical is neutral; by volume is a ranking.',
      when: 'Any report a person reads or compares between runs.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN products',
      sql: `select s.warehouse, sum(s.units * p.width * p.length * p.height) as volume
from stock s
left join products p on p.id = s.product_id
group by s.warehouse
order by s.warehouse;`,
      verdict: 'differs',
      differsOn: ['unlisted-product'],
      explanation: 'Keeps Guindy, whose only product is unknown, with a NULL volume. Ambattur still shows 24, because SUM skips the NULL from its unknown product — so the bad row is hidden there anyway.',
      readability: 'Same shape.',
      performance: 'Same at this size.',
      prefer: 'The reference if unknown products should be ignored; LEFT JOIN if you want warehouses with unknown stock to show up for checking.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the units',
      sql: `select s.warehouse, sum(p.width * p.length * p.height) as volume
from stock s
join products p on p.id = s.product_id
group by s.warehouse
order by s.warehouse;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the totals are too small.',
      where: 'The expression inside SUM.',
      why: 'It adds the volume of ONE box per product, ignoring how many boxes there are. It happens to agree when every count is 1.',
      diagnose: 'Recompute one warehouse by hand, row by row, and compare.',
      fix: 'Multiply by `s.units`.',
      prevent: 'Write the formula for one row in words first: units × width × length × height.',
    },
    {
      name: 'Per-row value without an aggregate',
      sql: `select s.warehouse, s.units * p.width * p.length * p.height as volume
from stock s
join products p on p.id = s.product_id
group by s.warehouse;`,
      errorPattern: 'column "s.units" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses `s.units`.',
      where: 'The SELECT list — the expression outside SUM.',
      why: 'A warehouse group holds several rows with different units; without SUM there is no single value to return.',
      diagnose: 'The message names the first column it could not place: wrap the whole expression in an aggregate.',
      fix: '`sum(s.units * p.width * p.length * p.height)`.',
      prevent: 'Every SELECT expression after GROUP BY is either a grouping column or inside an aggregate.',
    },
  ],
  experiments: [
    {
      name: 'Look at each row’s volume',
      hypothesis: 'Showing the per-row volume makes the SUM checkable by hand.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.warehouse, p.name, s.units * p.width * p.length * p.height as volume
from stock s
join products p on p.id = s.product_id
order by s.warehouse, p.name;`,
      why: 'Without GROUP BY each stock row shows its own volume: Ambattur 240 and 20, Guindy 24 and 60, Porur 0.',
      conclusion: 'An aggregate is easier to trust once you have seen the rows it adds up.',
      changesResult: true,
    },
    {
      name: 'Taller kettle boxes',
      hypothesis: 'Doubling the kettle box’s height changes the two warehouses that stock kettles.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update products set height = 8 where id = 1'],
      why: 'A kettle unit grows from 24 to 48: Ambattur goes from 260 to 500, Guindy from 84 to 108. Porur has no kettles.',
      conclusion: 'A change in the reference table flows into every total that uses it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A logistics firm wants to know how much space each of its Chennai warehouses is using, from the stock list and each product’s box size.',
    statement: 'For each warehouse, return the total volume of its stock: units × width × length × height summed over its products. Ignore stock rows whose product id is unknown. The rows may come in any order.',
    objective: 'Combine a join, arithmetic on columns from both tables, and an aggregate over that arithmetic.',
    assumptions: ['Dimensions are positive integers.', 'Unknown product ids are data errors and are left out.'],
    intuition: 'Work out the space each stock row takes, then add the rows up per warehouse.',
    construction: ['Join stock to products on the product id.', 'Compute units × width × length × height per row; check one by hand.', 'Wrap it in SUM and group by warehouse.', 'Optionally sort by warehouse for readability; any order is accepted.'],
    processing: 'Logically: FROM stock → JOIN products (unknown products dropped) → GROUP BY warehouse → SELECT computes SUM of the per-row volume → ORDER BY warehouse (for display only).',
    complexity: 'One hash join on the product id and one grouping pass: about O(s + p).',
    mistakes: ['Leaving out the units.', 'Putting the per-row expression in SELECT without SUM.', 'Not noticing that an inner join silently drops unknown products.'],
    hints: ['What is the volume of one stock row?', 'Where do the dimensions come from?', 'What happens to a stock row whose product is missing?'],
    edgeCases: ['Zero units: volume 0, warehouse still listed.', 'Unknown product id: row dropped.', 'No stock: empty result.'],
    practice: 'For each warehouse, return the product taking up the most space and its volume, ties broken by product name.',
  },
};
