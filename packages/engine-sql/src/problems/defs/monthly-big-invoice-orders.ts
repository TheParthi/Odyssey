import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select to_char(order_date, 'YYYY-MM') as month,
       count(distinct order_id) as order_count,
       count(distinct customer_id) as customer_count
from orders
where invoice > 20
group by to_char(order_date, 'YYYY-MM')
order by month;`;

export const monthlyBigInvoiceOrders: SqlProblemDef = {
  id: 'monthly-big-invoice-orders',
  title: 'Large orders and their customers, month by month',
  catalogueIds: ['lc1565'],
  interpreted: false,
  area: 10,
  concepts: ['WHERE filters rows before grouping', 'grouping by a formatted month (YYYY-MM)', 'COUNT(DISTINCT …) counts each customer once', 'strict "above" comparison'],
  tables: [
    {
      name: 'orders',
      meaning: 'Orders placed with a stationery wholesaler, with the invoice amount of each order.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number, unique for every order.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'customer_id', type: 'integer', meaning: 'The shop that placed the order.' },
        { name: 'invoice', type: 'integer', meaning: 'Invoice amount of the order, in whole dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'January has two large orders from the same shop (2 orders, 1 customer), February three large orders from two shops, March only small orders so it is left out, April one large order.',
      rows: {
        orders: [
          [1, '2024-01-04', 11, 45],
          [2, '2024-01-19', 11, 32],
          [3, '2024-01-27', 12, 18],
          [4, '2024-02-02', 13, 60],
          [5, '2024-02-14', 12, 25],
          [6, '2024-02-28', 13, 90],
          [7, '2024-03-09', 14, 12],
          [8, '2024-03-22', 11, 9],
          [9, '2024-04-01', 14, 75],
        ],
      },
    },
    {
      id: 'edges-and-years',
      name: 'Invoices of exactly 20 and months in two years',
      why: 'Invoices of exactly 20 are not above 20 and must be dropped; 31 December and 1 January fall in different months, and March 2023 and March 2024 are two separate months.',
      rows: {
        orders: [
          [21, '2023-12-31', 31, 21],
          [22, '2024-01-01', 31, 20],
          [23, '2024-01-01', 32, 21],
          [24, '2023-03-15', 33, 50],
          [25, '2024-03-15', 33, 50],
          [26, '2024-03-31', 34, 20],
        ],
      },
    },
    {
      id: 'all-small-invoices',
      name: 'Only small invoices',
      why: 'Every invoice is 20 or less, so no month has a qualifying order and the answer is empty.',
      rows: {
        orders: [
          [41, '2024-05-02', 51, 20],
          [42, '2024-05-17', 52, 7],
          [43, '2024-06-11', 51, 15],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['month', 'order_count', 'customer_count'],
      rows: [['2024-01', 2, 1], ['2024-02', 3, 2], ['2024-04', 1, 1]],
    },
    'edges-and-years': {
      columns: ['month', 'order_count', 'customer_count'],
      rows: [['2023-03', 1, 1], ['2023-12', 1, 1], ['2024-01', 1, 1], ['2024-03', 1, 1]],
    },
    'all-small-invoices': {
      columns: ['month', 'order_count', 'customer_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each order date into its year and month, written like 2024-01.',
      why: 'The report is per calendar month, and a month is only identified fully together with its year.',
      how: "to_char('2024-01-19', 'YYYY-MM') gives '2024-01', so orders 1 and 2 land in the same month.",
      alternatives: "to_char(date_trunc('month', order_date), 'YYYY-MM') gives the same text; MySQL writes DATE_FORMAT(order_date, '%Y-%m').",
      tradeoff: 'Text labels sort correctly because the year comes first and the month is zero-padded.',
      when: 'Any monthly report whose month must be shown as YYYY-MM text.',
    },
    {
      line: 2,
      what: 'Counts the different large orders in each month.',
      why: 'The question asks how many distinct orders qualified in the month.',
      how: 'February keeps orders 4, 5 and 6, so its order_count is 3.',
      alternatives: 'count(*) gives the same number because order_id is the key and never repeats.',
      tradeoff: 'DISTINCT states the intent exactly and stays right even if a join ever duplicated rows.',
      when: 'Counting unique things inside each group of a report.',
    },
    {
      line: 3,
      what: 'Counts the different shops that placed a large order that month.',
      why: 'A shop with two large orders in one month is still one customer for that month.',
      how: 'January has orders 1 and 2, both from shop 11, so customer_count is 1, not 2.',
      alternatives: 'count(customer_id) without DISTINCT counts orders again, which is the common mistake.',
      tradeoff: 'COUNT(DISTINCT) needs a sort or hash per group, a small price for the right number.',
      when: 'Whenever a group can hold several rows for the same person.',
    },
    {
      line: 4,
      what: 'Reads the orders table, the only table this question needs.',
      why: 'Order date, customer and invoice all live on the order row itself.',
      how: 'The sample has nine orders across January to April 2024.',
      alternatives: 'No join is needed; a customers table would only add names.',
      tradeoff: 'A single table keeps the query cheap and easy to follow.',
      when: 'Reports built from one fact table.',
    },
    {
      line: 5,
      what: 'Keeps only orders whose invoice is strictly above 20.',
      why: 'Small orders do not count, and a month with only small orders must not appear at all.',
      how: 'Orders 3, 7 and 8 are dropped; March then has no rows left, so no March group is formed.',
      alternatives: 'HAVING could not do this: it filters whole months, not single orders.',
      tradeoff: 'Filtering in WHERE shrinks the data before grouping, which is both correct and cheaper.',
      when: 'Any condition about individual rows rather than about groups.',
    },
    {
      line: 6,
      what: 'Forms one group per year-month label.',
      why: 'Each output row is one month, so the rows must be gathered by month.',
      how: 'Orders 4, 5 and 6 all give 2024-02 and become one group.',
      alternatives: "group by date_trunc('month', order_date) groups by the first day of the month instead of text.",
      tradeoff: 'Repeating the select expression in GROUP BY is portable; grouping by the alias also works in PostgreSQL.',
      when: 'Grouping by a computed value rather than a plain column.',
    },
    {
      line: 7,
      what: 'Lists the months from earliest to latest and ends the statement.',
      why: 'Any order is accepted, but calendar order makes the result easy to check.',
      how: 'The sample prints 2024-01, 2024-02 and 2024-04 in that order.',
      alternatives: 'order by order_count desc would show the busiest month first.',
      tradeoff: 'Ordering costs a small sort over a handful of month rows.',
      when: 'Presenting any month-by-month report.',
    },
  ],
  alternatives: [
    {
      name: 'Group by the first day of the month',
      sql: `select to_char(date_trunc('month', order_date), 'YYYY-MM') as month,
       count(distinct order_id) as order_count,
       count(distinct customer_id) as customer_count
from orders
where invoice > 20
group by date_trunc('month', order_date)
order by month;`,
      verdict: 'equivalent',
      explanation: 'date_trunc maps every date to the first day of its month, so the groups are the same months; the label is formatted afterwards.',
      readability: 'Separates "which month" from "how to print it".',
      performance: 'Same single pass and grouping.',
      prefer: 'This when the month should stay a real date for further date maths.',
    },
    {
      name: 'Counting invoices of 20 too',
      sql: `select to_char(order_date, 'YYYY-MM') as month,
       count(distinct order_id) as order_count,
       count(distinct customer_id) as customer_count
from orders
where invoice >= 20
group by to_char(order_date, 'YYYY-MM')
order by month;`,
      verdict: 'differs',
      differsOn: ['edges-and-years', 'all-small-invoices'],
      explanation: 'An invoice of exactly 20 is not above 20, but >= lets it in, so the boundary months gain an order and a customer, and a month of 20s appears.',
      readability: 'Differs from the reference by one character.',
      performance: 'Identical.',
      prefer: 'The reference: "above 20" is strict.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select date_format(order_date, '%Y-%m') as month,
       count(distinct order_id) as order_count,
       count(distinct customer_id) as customer_count
from orders
where invoice > 20
group by date_format(order_date, '%Y-%m');`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement before reading any row.',
      where: "`date_format(order_date, '%Y-%m')` in SELECT and GROUP BY.",
      why: 'DATE_FORMAT is a MySQL function; PostgreSQL formats dates with to_char and its own pattern letters.',
      diagnose: 'A "function date_format(date, unknown) does not exist" error names the missing function.',
      fix: "Write to_char(order_date, 'YYYY-MM').",
      prevent: 'Translate MySQL date helpers before running: DATE_FORMAT → to_char, YEAR() → extract(year from …).',
    },
    {
      name: 'Counting customers without DISTINCT',
      sql: `select to_char(order_date, 'YYYY-MM') as month,
       count(distinct order_id) as order_count,
       count(customer_id) as customer_count
from orders
where invoice > 20
group by to_char(order_date, 'YYYY-MM')
order by month;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but a shop with two large orders in one month is counted twice.',
      where: '`count(customer_id)` on line 3.',
      why: 'COUNT of a column counts non-NULL rows, not different values; January has two rows for shop 11.',
      diagnose: 'customer_count equals order_count in a month where one shop ordered twice.',
      fix: 'Use count(distinct customer_id).',
      prevent: 'Ask "can the same person appear twice in this group?" before choosing COUNT or COUNT(DISTINCT).',
    },
  ],
  experiments: [
    {
      name: 'One March order grows above 20',
      hypothesis: 'Raising order 7 to an invoice of 21 makes March appear with one order and one customer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update orders set invoice = 21 where order_id = 7'],
      changesResult: true,
      why: 'Order 7 now passes the WHERE filter, so a 2024-03 group exists.',
      conclusion: 'Months appear only when at least one order survives the filter; there is no row for empty months.',
    },
    {
      name: 'COUNT(*) instead of COUNT(DISTINCT order_id)',
      hypothesis: 'Because order_id is the key, counting rows gives the same order_count.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select to_char(order_date, 'YYYY-MM') as month,
       count(*) as order_count,
       count(distinct customer_id) as customer_count
from orders
where invoice > 20
group by to_char(order_date, 'YYYY-MM')
order by month;`,
      changesResult: false,
      why: 'Each row is a different order, so rows and distinct orders are the same count.',
      conclusion: 'DISTINCT only matters for columns that can repeat inside a group, like customer_id.',
    },
  ],
  teaching: {
    scenario: 'A stationery wholesaler wants to know, month by month, how many sizeable orders came in and how many different shops placed them.',
    statement: 'For every month (written YYYY-MM) that has at least one order with an invoice above 20, return month, order_count (distinct orders above 20) and customer_count (distinct customers with such an order). Months with no such order are left out. Any order is accepted.',
    objective: 'Filter rows with WHERE, group by a formatted month, and count distinct values in each group.',
    assumptions: ['"Above 20" is strict: an invoice of exactly 20 does not count.', 'A month is a calendar month of a particular year, so March 2023 and March 2024 are different months.'],
    intuition: 'Throw away the small orders first, then pile the rest into one heap per year-month and count how many orders and how many different shops are in each heap.',
    construction: ['Keep orders with invoice > 20.', "Label each order with to_char(order_date, 'YYYY-MM').", 'Group by that label.', 'Count distinct orders and distinct customers per group.'],
    processing: 'FROM orders → WHERE invoice > 20 → GROUP BY year-month → COUNT(DISTINCT …) twice → SELECT → ORDER BY month.',
    complexity: 'One scan of orders plus a grouping step: about O(n log n) for n orders.',
    mistakes: ['Using >= 20 instead of > 20.', 'Counting customer rows instead of distinct customers.', 'Grouping by the month number alone and merging different years.'],
    hints: ['Should the invoice condition go in WHERE or HAVING?', 'Shop 11 ordered twice in January: how many customers is that?', 'How do you print a date as 2024-01 in PostgreSQL?'],
    edgeCases: ['An invoice of exactly 20 is excluded.', 'Orders on 31 December and 1 January fall in different months.', 'The same month number in two years gives two rows.', 'A month with only small orders does not appear.'],
    postgresNotes: ["MySQL's DATE_FORMAT(d, '%Y-%m') becomes to_char(d, 'YYYY-MM') in PostgreSQL.", 'MySQL YEAR() and MONTH() become extract(year from d) and extract(month from d).'],
    practice: 'Also return the total invoice amount of the large orders in each month, as a column named total_invoice.',
  },
};
