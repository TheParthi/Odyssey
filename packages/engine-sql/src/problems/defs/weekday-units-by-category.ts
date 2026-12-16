import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select i.item_category as "Category",
       sum(case when extract(isodow from o.order_date) = 1 then o.quantity else 0 end) as "Monday",
       sum(case when extract(isodow from o.order_date) = 2 then o.quantity else 0 end) as "Tuesday",
       sum(case when extract(isodow from o.order_date) = 3 then o.quantity else 0 end) as "Wednesday",
       sum(case when extract(isodow from o.order_date) = 4 then o.quantity else 0 end) as "Thursday",
       sum(case when extract(isodow from o.order_date) = 5 then o.quantity else 0 end) as "Friday",
       sum(case when extract(isodow from o.order_date) = 6 then o.quantity else 0 end) as "Saturday",
       sum(case when extract(isodow from o.order_date) = 7 then o.quantity else 0 end) as "Sunday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category
order by i.item_category;`;

export const weekdayUnitsByCategory: SqlProblemDef = {
  id: 'weekday-units-by-category',
  title: 'Units sold per category for each day of the week',
  catalogueIds: ['lc1479'],
  interpreted: false,
  area: 14,
  concepts: [
    'pivot with conditional aggregation: one SUM(CASE …) per output column',
    'extract(isodow …) numbers Monday 1 to Sunday 7',
    'LEFT JOIN from the item list keeps categories with no orders',
    'quoted aliases keep capital letters in column names',
  ],
  tables: [
    {
      name: 'items',
      meaning: 'The catalogue of a small online homeware shop.',
      columns: [
        { name: 'item_id', type: 'text', primaryKey: true, meaning: 'The item’s stock code.' },
        { name: 'item_name', type: 'text', meaning: 'The name shown on the shop page.' },
        { name: 'item_category', type: 'text', meaning: 'The department the item is filed under.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Order lines: one row per item in a customer order.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order the line belongs to.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed the order.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'item_id', type: 'text', primaryKey: true, references: 'items.item_id', meaning: 'The item ordered on this line.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of the item were ordered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two weeks of orders: Book units on two different Mondays add up to 4, Kitchen sells on a Monday and a Sunday, Lighting on Thursday and Friday, and Outdoor has no orders but must still appear with seven zeros.',
      rows: {
        items: [
          ['BK1', 'Atlas of Rivers', 'Book'],
          ['BK2', 'Night Garden', 'Book'],
          ['KT1', 'Steel Kettle', 'Kitchen'],
          ['LM1', 'Desk Lamp', 'Lighting'],
          ['UM1', 'Folding Umbrella', 'Outdoor'],
        ],
        orders: [
          [501, 21, '2025-02-03', 'BK1', 2],
          [501, 21, '2025-02-03', 'KT1', 1],
          [502, 22, '2025-02-04', 'BK2', 3],
          [503, 23, '2025-02-06', 'LM1', 4],
          [504, 21, '2025-02-08', 'BK1', 1],
          [505, 24, '2025-02-09', 'KT1', 5],
          [506, 22, '2025-02-10', 'BK2', 2],
          [507, 25, '2025-02-14', 'LM1', 1],
        ],
      },
    },
    {
      id: 'sunday-and-silent-category',
      name: 'Sunday sales and a silent category',
      why: 'Two Sports items sell on Sunday 2025-03-02 and must merge into one Sports row, while Games has an item but no orders and must show zeros. Sunday is where MySQL and PostgreSQL day numbers disagree.',
      rows: {
        items: [
          ['TN1', 'Tennis Balls', 'Sports'],
          ['YG1', 'Yoga Mat', 'Sports'],
          ['CH1', 'Chess Set', 'Games'],
        ],
        orders: [
          [601, 31, '2025-03-02', 'TN1', 6],
          [602, 32, '2025-03-02', 'YG1', 1],
          [603, 33, '2025-03-05', 'TN1', 2],
        ],
      },
    },
    {
      id: 'empty-catalogue',
      name: 'Empty catalogue',
      why: 'With no items there are no categories to report, so the answer has no rows.',
      rows: { items: [], orders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['Category', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      rows: [['Book', 4, 3, 0, 0, 0, 1, 0], ['Kitchen', 1, 0, 0, 0, 0, 0, 5], ['Lighting', 0, 0, 0, 4, 1, 0, 0], ['Outdoor', 0, 0, 0, 0, 0, 0, 0]],
    },
    'sunday-and-silent-category': {
      columns: ['Category', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      rows: [['Games', 0, 0, 0, 0, 0, 0, 0], ['Sports', 0, 0, 2, 0, 0, 0, 7]],
    },
    'empty-catalogue': {
      columns: ['Category', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the category, under the column name Category with a capital C.',
      why: 'The answer has one row per category, and the expected column is spelled Category.',
      how: 'Book, Kitchen, Lighting and Outdoor become the four rows of the sample.',
      alternatives: 'Without double quotes PostgreSQL would fold the alias to lower-case category.',
      tradeoff: 'Quoted names keep the capital but must then be quoted every time they are used.',
      when: 'Whenever an output column name needs capitals or spaces.',
    },
    {
      line: 2,
      what: 'Adds up the units ordered on Mondays, counting other days as 0.',
      why: 'A pivot turns each weekday into its own column with one conditional sum per column.',
      how: 'Book sold 2 on Monday 2025-02-03 and 2 on Monday 2025-02-10, so Book’s Monday is 4.',
      alternatives: 'sum(o.quantity) filter (where extract(isodow from o.order_date) = 1) with coalesce does the same.',
      tradeoff: 'CASE … ELSE 0 gives 0 directly where FILTER would give NULL and need coalesce.',
      when: 'Any report that spreads one row’s values across several columns.',
    },
    {
      line: 3,
      what: 'Adds up the units ordered on Tuesdays (isodow 2).',
      why: 'Each weekday needs its own column, so each gets its own conditional sum.',
      how: 'Night Garden sold 3 on Tuesday 2025-02-04, so Book’s Tuesday is 3.',
      alternatives: "to_char(o.order_date, 'ID') = '2' also picks Tuesdays, as text.",
      tradeoff: 'extract returns a number, so comparing with 2 needs no quotes.',
      when: 'The same pattern repeats for every day of the week.',
    },
    {
      line: 4,
      what: 'Adds up the units ordered on Wednesdays (isodow 3).',
      why: 'Wednesday must appear even when nothing sold, which the ELSE 0 guarantees.',
      how: 'No sample order falls on a Wednesday, so every category shows 0 here.',
      alternatives: "to_char(o.order_date, 'Dy') = 'Wed' compares the day name instead of a number.",
      tradeoff: 'Day names depend on the locale; day numbers do not.',
      when: 'Columns that must exist even when they are all zero.',
    },
    {
      line: 5,
      what: 'Adds up the units ordered on Thursdays (isodow 4).',
      why: 'Thursday is the fourth day of the ISO week, which starts on Monday.',
      how: 'Desk Lamp sold 4 on Thursday 2025-02-06, so Lighting’s Thursday is 4.',
      alternatives: 'extract(dow …) would also give 4 for Thursday; the two only disagree on Sunday.',
      tradeoff: 'Using isodow everywhere avoids a special case on one line.',
      when: 'Weekday reports where the week starts on Monday.',
    },
    {
      line: 6,
      what: 'Adds up the units ordered on Fridays (isodow 5).',
      why: 'Friday gets its own column like every other weekday.',
      how: 'Desk Lamp sold 1 on Friday 2025-02-14, so Lighting’s Friday is 1.',
      alternatives: 'A long-format GROUP BY category, weekday would give the same numbers as rows.',
      tradeoff: 'Rows are easier to compute; columns are what this report asks for.',
      when: 'When the reader wants a grid rather than a list.',
    },
    {
      line: 7,
      what: 'Adds up the units ordered on Saturdays (isodow 6).',
      why: 'Saturday is a column of its own in the requested layout.',
      how: 'Atlas of Rivers sold 1 on Saturday 2025-02-08, so Book’s Saturday is 1.',
      alternatives: 'MySQL’s DAYOFWEEK would call Saturday 7, which is why copied solutions go wrong.',
      tradeoff: 'Each engine numbers days differently, so check the numbering before reusing code.',
      when: 'Porting date logic between database engines.',
    },
    {
      line: 8,
      what: 'Adds up the units ordered on Sundays, which isodow numbers 7.',
      why: 'Sunday is the last column, and isodow is the numbering that puts it at 7.',
      how: 'Steel Kettle sold 5 on Sunday 2025-02-09, so Kitchen’s Sunday is 5.',
      alternatives: 'extract(dow …) numbers Sunday 0, so testing it for 7 would never match.',
      tradeoff: 'isodow is the safer choice for a Monday-to-Sunday week.',
      when: 'Whenever Sunday must be handled, which is where numbering schemes differ.',
    },
    {
      line: 9,
      what: 'Reads the item catalogue first, calling it i.',
      why: 'Every category in the catalogue must appear, even one with no orders.',
      how: 'Five items in four categories, one of them (Outdoor) never ordered.',
      alternatives: 'Starting from orders would need a RIGHT JOIN to keep Outdoor, as the MySQL solution does.',
      tradeoff: 'A LEFT JOIN from the full list reads more naturally than a RIGHT JOIN.',
      when: 'Reports whose rows are defined by a reference list rather than by activity.',
    },
    {
      line: 10,
      what: 'Attaches each item’s order lines, keeping items that have none.',
      why: 'An inner join would drop Outdoor, which must still be shown with zeros.',
      how: 'Folding Umbrella has no orders, so it gets one row whose order columns are all NULL.',
      alternatives: 'An inner join gives the same numbers but loses categories with no sales.',
      tradeoff: 'The NULL row adds nothing to any sum, because every CASE turns it into 0.',
      when: 'Counting activity per member of a list when some members have none.',
    },
    {
      line: 11,
      what: 'Makes one group per category, merging all items of that category.',
      why: 'The report is per category, not per item, so Atlas of Rivers and Night Garden share one row.',
      how: 'Book’s group holds four order lines from two items.',
      alternatives: 'Grouping by item_id too would split Book into two rows.',
      tradeoff: 'Grouping by exactly the reported column gives exactly one row each.',
      when: 'Rolling items up to a higher level such as a department.',
    },
    {
      line: 12,
      what: 'Sorts the categories alphabetically and ends the statement.',
      why: 'The question asks for the result ordered by category.',
      how: 'Book, Kitchen, Lighting, Outdoor.',
      alternatives: 'order by "Category" uses the quoted output alias and sorts the same way.',
      tradeoff: 'Ordering by the source column avoids having to quote the alias.',
      when: 'Any report with a requested sort order.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER with COALESCE',
      sql: `select i.item_category as "Category",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 1), 0) as "Monday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 2), 0) as "Tuesday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 3), 0) as "Wednesday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 4), 0) as "Thursday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 5), 0) as "Friday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 6), 0) as "Saturday",
       coalesce(sum(o.quantity) filter (where extract(isodow from o.order_date) = 7), 0) as "Sunday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category
order by i.item_category;`,
      verdict: 'equivalent',
      explanation: 'FILTER keeps only the matching rows for each sum; a day with none gives NULL, which coalesce turns into 0.',
      readability: 'States the condition apart from the value being summed.',
      performance: 'The same single pass.',
      prefer: 'Either; FILTER is PostgreSQL-specific, CASE works everywhere.',
    },
    {
      name: 'Grouped by item as well',
      sql: `select i.item_category as "Category",
       sum(case when extract(isodow from o.order_date) = 1 then o.quantity else 0 end) as "Monday",
       sum(case when extract(isodow from o.order_date) = 2 then o.quantity else 0 end) as "Tuesday",
       sum(case when extract(isodow from o.order_date) = 3 then o.quantity else 0 end) as "Wednesday",
       sum(case when extract(isodow from o.order_date) = 4 then o.quantity else 0 end) as "Thursday",
       sum(case when extract(isodow from o.order_date) = 5 then o.quantity else 0 end) as "Friday",
       sum(case when extract(isodow from o.order_date) = 6 then o.quantity else 0 end) as "Saturday",
       sum(case when extract(isodow from o.order_date) = 7 then o.quantity else 0 end) as "Sunday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category, i.item_id
order by i.item_category, i.item_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'sunday-and-silent-category'],
      explanation: 'Each item becomes its own row, so a category with two items (Book, Sports) appears twice with split totals.',
      readability: 'Looks almost identical, which makes the extra key easy to miss.',
      performance: 'The same.',
      prefer: 'The reference: the report is per category.',
    },
  ],
  debugging: [
    {
      name: 'Inner join loses silent categories',
      sql: `select i.item_category as "Category",
       sum(case when extract(isodow from o.order_date) = 1 then o.quantity else 0 end) as "Monday",
       sum(case when extract(isodow from o.order_date) = 2 then o.quantity else 0 end) as "Tuesday",
       sum(case when extract(isodow from o.order_date) = 3 then o.quantity else 0 end) as "Wednesday",
       sum(case when extract(isodow from o.order_date) = 4 then o.quantity else 0 end) as "Thursday",
       sum(case when extract(isodow from o.order_date) = 5 then o.quantity else 0 end) as "Friday",
       sum(case when extract(isodow from o.order_date) = 6 then o.quantity else 0 end) as "Saturday",
       sum(case when extract(isodow from o.order_date) = 7 then o.quantity else 0 end) as "Sunday"
from orders o
join items i on i.item_id = o.item_id
group by i.item_category
order by i.item_category;`,
      errorPattern: null,
      differsOn: ['sample', 'sunday-and-silent-category'],
      what: 'No error, but Outdoor and Games disappear instead of showing seven zeros.',
      where: 'Starting from orders with an inner join.',
      why: 'A category whose items were never ordered has no order rows to join to.',
      diagnose: 'Compare the categories in the result with select distinct item_category from items.',
      fix: 'Start from items and LEFT JOIN orders.',
      prevent: 'When the question lists every member of a group, start from the table that has every member.',
    },
    {
      name: 'Sunday as 7 with dow',
      sql: `select i.item_category as "Category",
       sum(case when extract(dow from o.order_date) = 1 then o.quantity else 0 end) as "Monday",
       sum(case when extract(dow from o.order_date) = 2 then o.quantity else 0 end) as "Tuesday",
       sum(case when extract(dow from o.order_date) = 3 then o.quantity else 0 end) as "Wednesday",
       sum(case when extract(dow from o.order_date) = 4 then o.quantity else 0 end) as "Thursday",
       sum(case when extract(dow from o.order_date) = 5 then o.quantity else 0 end) as "Friday",
       sum(case when extract(dow from o.order_date) = 6 then o.quantity else 0 end) as "Saturday",
       sum(case when extract(dow from o.order_date) = 7 then o.quantity else 0 end) as "Sunday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category
order by i.item_category;`,
      errorPattern: null,
      differsOn: ['sample', 'sunday-and-silent-category'],
      what: 'No error, but every Sunday column is 0.',
      where: '`extract(dow …) = 7` on the last line of the pivot.',
      why: 'dow numbers Sunday 0 and Saturday 6, so no date ever has dow 7.',
      diagnose: 'Units are missing in total: Kitchen’s 5 kettles sold on 2025-02-09 have vanished.',
      fix: 'Use isodow (Monday 1 … Sunday 7), or test dow = 0 for Sunday.',
      prevent: 'Check the numbering with select extract(dow from date \'2025-02-09\') before relying on it.',
    },
    {
      name: 'MySQL DAYOFWEEK',
      sql: `select i.item_category as "Category",
       sum(case when dayofweek(o.order_date) = 2 then o.quantity else 0 end) as "Monday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category;`,
      errorPattern: 'function dayofweek\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`dayofweek(o.order_date)`.',
      why: 'DAYOFWEEK is a MySQL function; PostgreSQL uses extract(dow …) or extract(isodow …).',
      diagnose: 'A “function dayofweek(date) does not exist” error.',
      fix: 'Replace it with extract(isodow from o.order_date) and renumber: Monday is 1, Sunday is 7.',
      prevent: 'Translate MySQL date functions before running copied queries.',
    },
  ],
  experiments: [
    {
      name: 'The umbrella finally sells',
      hypothesis: 'Three umbrellas ordered on a Wednesday fill Outdoor’s Wednesday column.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, order_date, item_id, quantity) values (508, 26, '2025-02-12', 'UM1', 3)"],
      changesResult: true,
      why: '2025-02-12 is a Wednesday, so Outdoor’s row changes from all zeros to 3 under Wednesday.',
      conclusion: 'The row for Outdoor existed all along because of the LEFT JOIN; only its numbers change.',
    },
    {
      name: 'Day numbers from to_char instead of extract',
      hypothesis: "to_char(order_date, 'ID') gives the same ISO day numbers as text, so the answer does not change.",
      caseId: 'sample',
      before: REFERENCE,
      after: `select i.item_category as "Category",
       sum(case when to_char(o.order_date, 'ID') = '1' then o.quantity else 0 end) as "Monday",
       sum(case when to_char(o.order_date, 'ID') = '2' then o.quantity else 0 end) as "Tuesday",
       sum(case when to_char(o.order_date, 'ID') = '3' then o.quantity else 0 end) as "Wednesday",
       sum(case when to_char(o.order_date, 'ID') = '4' then o.quantity else 0 end) as "Thursday",
       sum(case when to_char(o.order_date, 'ID') = '5' then o.quantity else 0 end) as "Friday",
       sum(case when to_char(o.order_date, 'ID') = '6' then o.quantity else 0 end) as "Saturday",
       sum(case when to_char(o.order_date, 'ID') = '7' then o.quantity else 0 end) as "Sunday"
from items i
left join orders o on o.item_id = i.item_id
group by i.item_category
order by i.item_category;`,
      changesResult: false,
      why: "The 'ID' pattern is the ISO day of the week, the same Monday-1 to Sunday-7 numbering as isodow.",
      conclusion: 'Two different functions agree as long as they use the same numbering; the numbering is what matters.',
    },
  ],
  teaching: {
    scenario: 'A homeware shop wants to plan staff shifts, so it asks how many units of each department sell on each day of the week.',
    statement: 'Return one row per item category with the columns Category, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday and Sunday: the total quantity ordered of that category’s items on that weekday. Categories with no orders appear with zeros. Order by category.',
    objective: 'Build a pivot with one conditional SUM per weekday, keeping every category with a LEFT JOIN.',
    assumptions: [
      'The weekday is taken from order_date; dates from different weeks add together.',
      'Every category in items is reported, including one with no orders.',
      'Category names sort alphabetically with PostgreSQL’s default collation.',
    ],
    intuition: 'Picture seven buckets per category. Each order line drops its quantity into the bucket for its weekday; every other bucket gets 0.',
    construction: [
      'Start from items so every category is present.',
      'LEFT JOIN orders on item_id.',
      'Group by item_category.',
      'For each weekday, sum quantity when isodow matches, else 0, and give the column a quoted name.',
      'Order by category.',
    ],
    processing: 'FROM items → LEFT JOIN orders → GROUP BY item_category → seven SUM(CASE …) per group → SELECT with quoted aliases → ORDER BY category.',
    complexity: 'One join and one grouping pass over the order lines: about O(items + order lines).',
    mistakes: [
      'An inner join that drops categories with no orders.',
      'Using dow and expecting Sunday to be 7.',
      'Grouping by item as well as category.',
      'Unquoted aliases that come out as lower-case monday, tuesday …',
    ],
    hints: [
      'Which table has every category?',
      'How can a SUM add only Monday’s quantities?',
      'What number does PostgreSQL give Sunday?',
    ],
    edgeCases: [
      'A category with no orders: seven zeros.',
      'Several items in one category.',
      'Orders on the same weekday in different weeks.',
      'An empty catalogue: no rows.',
    ],
    postgresNotes: [
      'MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.',
      'MySQL’s DAYOFWEEK numbers Sunday 1 to Saturday 7; PostgreSQL’s extract(dow) numbers Sunday 0 to Saturday 6 and extract(isodow) Monday 1 to Sunday 7.',
      'Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case.',
      'MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END.',
    ],
    practice: 'Add a ninth column, Total, with the units sold for the whole week in each category.',
  },
};
