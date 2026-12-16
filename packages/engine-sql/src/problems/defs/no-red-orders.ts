import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.name
from sales_person s
where s.sales_id not in (
  select o.sales_id
  from orders o
  join company c on c.com_id = o.com_id
  where c.name = 'RED'
)
order by s.name;`;

export const noRedOrders: SqlProblemDef = {
  id: 'no-red-orders',
  title: 'Salespeople with no order from one company',
  catalogueIds: ['lc607'],
  interpreted: false,
  area: 12,
  concepts: ['anti-join with NOT IN', 'subquery over a join', 'people with no orders at all', 'string literals use single quotes'],
  tables: [
    {
      name: 'sales_person',
      meaning: 'The sales team of a stationery wholesaler.',
      columns: [
        { name: 'sales_id', type: 'integer', primaryKey: true, meaning: 'Salesperson number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary.' },
        { name: 'commission_rate', type: 'integer', meaning: 'Commission, in percent.' },
        { name: 'hire_date', type: 'date', meaning: 'When they joined.' },
      ],
    },
    {
      name: 'company',
      meaning: 'Client companies the wholesaler sells to.',
      columns: [
        { name: 'com_id', type: 'integer', primaryKey: true, meaning: 'Company number.' },
        { name: 'name', type: 'text', meaning: 'Company name.' },
        { name: 'city', type: 'text', meaning: 'Where the company is based.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order: which salesperson sold to which company.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'order_date', type: 'date', meaning: 'When it was placed.' },
        { name: 'com_id', type: 'integer', references: 'company.com_id', meaning: 'The buying company.' },
        { name: 'sales_id', type: 'integer', references: 'sales_person.sales_id', meaning: 'The salesperson who took it.' },
        { name: 'amount', type: 'integer', meaning: 'Order value.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kavya sold to RED and to BLUE, Imran only to RED, Leena only to GREEN, and Joel has no orders yet: Leena and Joel qualify.',
      rows: {
        sales_person: [
          [1, 'Kavya', 52000, 6, '2021-03-01'],
          [2, 'Imran', 41000, 5, '2022-07-15'],
          [3, 'Leena', 38000, 4, '2023-01-09'],
          [4, 'Joel', 30000, 3, '2025-11-20'],
        ],
        company: [
          [10, 'RED', 'Pune'],
          [11, 'BLUE', 'Chennai'],
          [12, 'GREEN', 'Kochi'],
        ],
        orders: [
          [100, '2026-01-04', 10, 1, 9000],
          [101, '2026-01-11', 11, 1, 4000],
          [102, '2026-02-02', 10, 2, 12000],
          [103, '2026-02-20', 12, 3, 2500],
        ],
      },
    },
    {
      id: 'no-red',
      name: 'Nobody sells to RED',
      why: 'RED is a client but has never ordered, so every salesperson qualifies — including the one with no orders at all.',
      rows: {
        sales_person: [
          [1, 'Kavya', 52000, 6, '2021-03-01'],
          [2, 'Imran', 41000, 5, '2022-07-15'],
        ],
        company: [
          [10, 'RED', 'Pune'],
          [11, 'BLUE', 'Chennai'],
        ],
        orders: [[200, '2026-03-03', 11, 1, 3000]],
      },
    },
    {
      id: 'all-red',
      name: 'Everyone sold to RED',
      why: 'Each salesperson has at least one RED order, even if they also sold elsewhere, so nobody qualifies and the answer is empty.',
      rows: {
        sales_person: [
          [1, 'Kavya', 52000, 6, '2021-03-01'],
          [2, 'Imran', 41000, 5, '2022-07-15'],
        ],
        company: [
          [10, 'RED', 'Pune'],
          [11, 'BLUE', 'Chennai'],
        ],
        orders: [
          [300, '2026-04-01', 10, 1, 5000],
          [301, '2026-04-02', 11, 2, 7000],
          [302, '2026-04-03', 10, 2, 1500],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name'],
      rows: [['Joel'], ['Leena']],
    },
    'no-red': {
      columns: ['name'],
      rows: [['Imran'], ['Kavya']],
    },
    'all-red': {
      columns: ['name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the names of the salespeople who pass the test below.',
      why: 'The question asks only for names.',
      how: 'One row per salesperson who survives WHERE.',
      alternatives: 'Selecting sales_id as well would tell apart two people with the same name.',
      tradeoff: 'Names are what was asked; ids would be safer for a follow-up query.',
      when: 'Listing people who meet a condition.',
    },
    {
      line: 2,
      what: 'Reads every salesperson, calling the table `s`.',
      why: 'Salespeople with no orders at all must be able to appear, so the list starts from them, not from orders.',
      how: 'Four salespeople in the sample, Joel among them with no orders.',
      alternatives: 'Starting from orders would never see Joel.',
      tradeoff: 'Start from the table whose rows can appear in the answer.',
      when: 'Any “who has not done X” question.',
    },
    {
      line: 3,
      what: 'Keeps a salesperson only if their id is not in the list built by the subquery.',
      why: 'The subquery lists everyone who sold to RED; the answer is everyone else.',
      how: 'NOT IN compares s.sales_id with each id in the list; Kavya (1) and Imran (2) are in it.',
      alternatives: 'NOT EXISTS with a correlated subquery, or a LEFT JOIN that keeps rows with no match.',
      tradeoff: 'NOT IN reads naturally but returns nothing if the list ever contains a NULL; here sales_id is never NULL.',
      when: 'Excluding rows that appear in another result.',
    },
    {
      line: 4,
      what: 'The subquery returns the salesperson of each order it keeps.',
      why: 'NOT IN needs a single column of ids to compare with.',
      how: 'One id per RED order; an id can repeat, which NOT IN does not mind.',
      alternatives: '`select distinct o.sales_id` gives the same answer with a shorter list.',
      tradeoff: 'DISTINCT is not needed for correctness here.',
      when: 'Building the list for an IN or NOT IN.',
    },
    {
      line: 5,
      what: 'Reads the orders inside the subquery.',
      why: 'Orders link salespeople to companies.',
      how: 'Four orders in the sample.',
      alternatives: 'There is no way to know who sold to RED without the orders table.',
      tradeoff: 'The link table is always needed between the two sides.',
      when: 'Many-to-many questions through an orders or bridge table.',
    },
    {
      line: 6,
      what: 'Attaches each order’s company, so the company name can be tested.',
      why: 'Orders hold only the company id; the name RED lives in company.',
      how: 'An inner join on com_id; every order has a company.',
      alternatives: 'A subquery `where o.com_id in (select com_id from company where name = \'RED\')`.',
      tradeoff: 'The join is direct; the nested IN avoids a join but nests twice.',
      when: 'Filtering on a column of a looked-up table.',
    },
    {
      line: 7,
      what: 'Keeps only orders placed by the company named RED.',
      why: 'Only RED orders disqualify a salesperson.',
      how: "Text is compared with a single-quoted literal: 'RED'. Orders 100 and 102 are kept.",
      alternatives: 'Comparing com_id with a known number would break if ids change.',
      tradeoff: 'Matching on the name follows the question; ids are faster but less readable.',
      when: 'Filtering on a name given in the question.',
    },
    {
      line: 9,
      what: 'Lists the names alphabetically and ends the statement.',
      why: 'Any order is accepted; alphabetical makes the result easy to check.',
      how: 'Sorts the surviving salespeople by name.',
      alternatives: 'Sort by sales_id to follow the team list.',
      tradeoff: 'A small sort for a predictable answer.',
      when: 'Presenting names to a person.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS',
      sql: `select s.name
from sales_person s
where not exists (
  select 1
  from orders o
  join company c on c.com_id = o.com_id
  where c.name = 'RED' and o.sales_id = s.sales_id
)
order by s.name;`,
      verdict: 'equivalent',
      explanation: 'For each salesperson, looks for a RED order of theirs and keeps them when none exists.',
      readability: 'A little longer; the correlation `o.sales_id = s.sales_id` must not be forgotten.',
      performance: 'PostgreSQL turns it into an anti-join; it is also safe if sales_id were ever NULL.',
      prefer: 'NOT EXISTS in production code; NOT IN is fine when the list can never hold NULL.',
    },
    {
      name: 'LEFT JOIN to RED orders, keep the misses',
      sql: `select s.name
from sales_person s
left join (
  select o.sales_id
  from orders o
  join company c on c.com_id = o.com_id
  where c.name = 'RED'
) r on r.sales_id = s.sales_id
where r.sales_id is null
order by s.name;`,
      verdict: 'equivalent',
      explanation: 'Joins each salesperson to their RED orders; those with no match get NULL and are kept.',
      readability: 'More moving parts; the filter on RED must sit inside the derived table.',
      performance: 'Similar to NOT EXISTS.',
      prefer: 'NOT EXISTS reads better; this pattern is useful when other columns of the match are needed.',
    },
  ],
  debugging: [
    {
      name: 'Filtering joined rows with <>',
      sql: `select distinct s.name
from sales_person s
join orders o on o.sales_id = s.sales_id
join company c on c.com_id = o.com_id
where c.name <> 'RED'
order by s.name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-red', 'all-red'],
      what: 'No error; Kavya appears (she has a BLUE order) and Joel disappears (he has no orders).',
      where: '`where c.name <> \'RED\'` on joined order rows.',
      why: 'It asks “who has at least one non-RED order”, not “who has no RED order”, and the inner join drops people with no orders.',
      diagnose: 'Check a salesperson with orders to both RED and another company.',
      fix: 'Exclude anyone who has a RED order: NOT IN or NOT EXISTS over the RED orders.',
      prevent: 'Turn “has no X” into “not in the list of those who have X”.',
    },
    {
      name: 'Double quotes around RED',
      sql: `select s.name
from sales_person s
where s.sales_id not in (
  select o.sales_id
  from orders o
  join company c on c.com_id = o.com_id
  where c.name = "RED"
);`,
      errorPattern: 'column "RED" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"RED"` in the subquery.',
      why: 'In PostgreSQL double quotes name a column or table; text values take single quotes. MySQL accepts both by default.',
      diagnose: 'A “column does not exist” error naming a value you meant as text.',
      fix: "Write 'RED' with single quotes.",
      prevent: 'Single quotes for values, double quotes only for unusual identifiers.',
    },
  ],
  experiments: [
    {
      name: 'Leena takes a RED order',
      hypothesis: 'One RED order is enough to remove Leena from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, com_id, sales_id, amount) values (104, '2026-03-01', 10, 3, 800)"],
      why: 'Her id joins the subquery’s list, so NOT IN now rejects her; only Joel remains.',
      conclusion: 'Any single RED order disqualifies, however many other orders there are.',
      changesResult: true,
    },
    {
      name: 'Look at the subquery’s list',
      hypothesis: 'The list holds the ids of RED sellers, one per RED order.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select o.sales_id
from orders o
join company c on c.com_id = o.com_id
where c.name = 'RED'
order by o.sales_id;`,
      why: 'It returns 1 and 2: Kavya and Imran. Everyone else passes the NOT IN.',
      conclusion: 'Running a subquery on its own is the quickest way to check an anti-join.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A stationery wholesaler is reorganising its accounts and wants to know which salespeople have never sold anything to its client RED.',
    statement: 'Return the name of every salesperson who has no order with the company named RED — including salespeople with no orders at all. Any order is accepted.',
    objective: 'Write an anti-join: build the list of those who did something, then keep everyone not in it.',
    assumptions: ['Company names are unique.', 'sales_id in orders is never NULL.'],
    intuition: 'First find who sold to RED. Everyone else is the answer.',
    construction: ['Join orders to company and keep RED orders.', 'Take their sales_id as a list.', 'Select salespeople whose id is NOT IN that list.'],
    processing: 'The subquery runs first: FROM orders → JOIN company → WHERE name = RED → SELECT sales_id. Then FROM sales_person → WHERE NOT IN (list) → SELECT name → ORDER BY.',
    complexity: 'A join over the orders, then one lookup per salesperson; PostgreSQL usually hashes the list, so about O(s + o).',
    mistakes: ['Joining and filtering with <> \'RED\', which finds people with any other order.', 'Forgetting salespeople with no orders.', 'Double quotes around a text value in PostgreSQL.'],
    hints: ['Can you list everyone who did sell to RED?', 'How do you keep everyone not in a list?', 'Would a salesperson with no orders survive your query?'],
    edgeCases: ['A salesperson with no orders qualifies.', 'Orders to RED and other companies still disqualify.', 'If everyone sold to RED, the answer is empty.'],
    postgresNotes: [
      'In PostgreSQL "RED" in double quotes is a column name; text needs single quotes. MySQL accepts double-quoted text by default.',
      'NOT IN returns no rows at all if the subquery’s list contains a NULL — in both databases. NOT EXISTS does not have this trap.',
    ],
    practice: 'Return the salespeople who sold to RED and to at least one other company.',
  },
};
