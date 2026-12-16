import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sell_date,
       count(distinct product) as num_sold,
       string_agg(distinct product, ',' order by product) as products
from activities
group by sell_date
order by sell_date;`;

export const dailyProductList: SqlProblemDef = {
  id: 'daily-product-list',
  title: 'Products sold each day, as a list',
  catalogueIds: ['lc1484'],
  interpreted: false,
  area: 10,
  concepts: ['COUNT(DISTINCT …)', 'STRING_AGG with DISTINCT and ORDER BY', 'one text value built from many rows', 'duplicates in a table without a key'],
  tables: [
    {
      name: 'activities',
      meaning: 'A market stall’s sales log: one row per sale. The table has no key, so the same product can appear several times on one day.',
      columns: [
        { name: 'sell_date', type: 'date', meaning: 'Day of the sale.' },
        { name: 'product', type: 'text', meaning: 'What was sold.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 4 June basil sells twice but counts once, so three different products; on 5 June only limes; on 7 June mango and basil, listed alphabetically.',
      rows: {
        activities: [
          ['2024-06-04', 'Mango'],
          ['2024-06-04', 'Basil'],
          ['2024-06-05', 'Lime'],
          ['2024-06-04', 'Basil'],
          ['2024-06-07', 'Mango'],
          ['2024-06-04', 'Lime'],
          ['2024-06-07', 'Basil'],
        ],
      },
    },
    {
      id: 'repeats-only',
      name: 'The same product all day',
      why: 'Every sale on 10 June is coconut: one distinct product, named once, not “Coconut,Coconut,Coconut”.',
      rows: {
        activities: [
          ['2024-06-10', 'Coconut'],
          ['2024-06-10', 'Coconut'],
          ['2024-06-10', 'Coconut'],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales',
      why: 'An empty log has no days, so the answer is empty.',
      rows: { activities: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['sell_date', 'num_sold', 'products'],
      rows: [['2024-06-04', 3, 'Basil,Lime,Mango'], ['2024-06-05', 1, 'Lime'], ['2024-06-07', 2, 'Basil,Mango']],
    },
    'repeats-only': {
      columns: ['sell_date', 'num_sold', 'products'],
      rows: [['2024-06-10', 1, 'Coconut']],
    },
    'no-sales': {
      columns: ['sell_date', 'num_sold', 'products'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each day that had at least one sale.',
      why: 'The answer has one row per selling day.',
      how: 'sell_date is the grouping column, so it can be shown directly.',
      alternatives: 'Joining a calendar table would also list days without sales.',
      tradeoff: 'The question asks only about days that had sales.',
      when: 'Daily summaries of an event log.',
    },
    {
      line: 2,
      what: 'Counts the different products sold that day.',
      why: 'A product sold twice on one day is still one product.',
      how: 'DISTINCT removes repeats before counting: 4 June has Mango, Basil, Basil, Lime → 3.',
      alternatives: 'count(*) would count sales, not products.',
      tradeoff: 'DISTINCT costs a sort or hash per group; the question needs it.',
      when: 'Counting kinds of things rather than events.',
    },
    {
      line: 3,
      what: 'Joins the day’s different products into one comma-separated text, alphabetically.',
      why: 'The question wants the names in a single column, sorted, each once.',
      how: "string_agg glues values with ','; DISTINCT drops repeats and ORDER BY sorts them: 'Basil,Lime,Mango'.",
      alternatives: 'array_agg(distinct product order by product) gives an array instead of text.',
      tradeoff: 'Text matches the requested format; an array is easier to process further.',
      when: 'Turning many rows into one readable list.',
    },
    {
      line: 4,
      what: 'Reads every sale in the log.',
      why: 'All sales contribute to their day’s list.',
      how: 'Seven sales in the sample, on three days.',
      alternatives: 'No join is needed: the log holds everything.',
      tradeoff: 'A single-table aggregate keeps this simple.',
      when: 'Summaries of an event log.',
    },
    {
      line: 5,
      what: 'Makes one group per selling day.',
      why: 'Both the count and the list are per day.',
      how: 'The four 4 June sales form one group.',
      alternatives: 'Grouping by day and product would give one row per product instead.',
      tradeoff: 'One group per day gives one answer row per day.',
      when: 'Daily rollups of sales or visits.',
    },
    {
      line: 6,
      what: 'Lists the days in date order and ends the statement.',
      why: 'The result must be ordered by sell_date.',
      how: 'sell_date is a date, so it sorts chronologically.',
      alternatives: 'Descending order would show the latest day first.',
      tradeoff: 'The question asks for ascending dates.',
      when: 'Any time series shown oldest first.',
    },
  ],
  alternatives: [
    {
      name: 'De-duplicate first, then aggregate',
      sql: `select sell_date,
       count(*) as num_sold,
       string_agg(product, ',' order by product) as products
from (select distinct sell_date, product from activities) d
group by sell_date
order by sell_date;`,
      verdict: 'equivalent',
      explanation: 'The inner query keeps each day–product pair once, so plain count(*) and string_agg already see distinct products.',
      readability: 'Separates “remove repeats” from “summarise”.',
      performance: 'Similar: one de-duplication either way.',
      prefer: 'The reference: DISTINCT inside the aggregates says the same thing in one level.',
    },
    {
      name: 'Without DISTINCT',
      sql: `select sell_date,
       count(product) as num_sold,
       string_agg(product, ',' order by product) as products
from activities
group by sell_date
order by sell_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeats-only'],
      explanation: 'Repeated sales are counted and listed again: 4 June shows 4 and “Basil,Basil,Lime,Mango”.',
      readability: 'Looks the same.',
      performance: 'Slightly cheaper, but wrong.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'MySQL’s GROUP_CONCAT',
      sql: `select sell_date,
       count(distinct product) as num_sold,
       group_concat(distinct product order by product) as products
from activities
group by sell_date
order by sell_date;`,
      errorPattern: 'function group_concat',
      what: 'PostgreSQL refuses the statement.',
      where: '`group_concat(…)`.',
      why: 'GROUP_CONCAT is MySQL’s; PostgreSQL’s equivalent is STRING_AGG with an explicit separator.',
      diagnose: 'A “function group_concat … does not exist” error.',
      fix: "Use `string_agg(distinct product, ',' order by product)`.",
      prevent: 'Know the PostgreSQL name of each MySQL list function.',
    },
    {
      name: 'DISTINCT with a different ORDER BY',
      sql: `select sell_date,
       count(distinct product) as num_sold,
       string_agg(distinct product, ',' order by sell_date) as products
from activities
group by sell_date
order by sell_date;`,
      errorPattern: 'in an aggregate with DISTINCT, ORDER BY expressions must appear in argument list',
      what: 'PostgreSQL refuses the statement.',
      where: '`order by sell_date` inside string_agg.',
      why: 'With DISTINCT, the aggregate can only sort by the value it is de-duplicating.',
      diagnose: 'The error names DISTINCT and ORDER BY in an aggregate.',
      fix: 'Order by product, the aggregated value.',
      prevent: 'Inside DISTINCT aggregates, ORDER BY the argument itself.',
    },
  ],
  experiments: [
    {
      name: 'An apricot on 5 June',
      hypothesis: 'One apricot sale makes 5 June show 2 products, listed as “Apricot,Lime”.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activities (sell_date, product) values ('2024-06-05', 'Apricot')"],
      why: 'Apricot sorts before Lime, so it is listed first.',
      conclusion: 'The list is sorted by name, not by when the sale happened.',
      changesResult: true,
    },
    {
      name: 'Collect an array instead',
      hypothesis: 'array_agg shows the same products as an array value rather than comma-separated text.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select sell_date,
       array_length(array_agg(distinct product), 1) as num_sold,
       array_to_string(array_agg(distinct product order by product), ' | ') as products
from activities
group by sell_date
order by sell_date;`,
      why: 'The counts agree; the separator changes to “ | ”, showing that the list text is only formatting.',
      conclusion: 'STRING_AGG is an array of values joined with a separator.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A market stall wants a daily summary: how many different products it sold each day, and which ones.',
    statement: 'Return sell_date, num_sold (the number of different products sold that day) and products (those product names, each once, in alphabetical order, separated by commas), ordered by sell_date.',
    objective: 'Use COUNT(DISTINCT …) and STRING_AGG(DISTINCT … ORDER BY …) to summarise each group.',
    assumptions: ['Product names have no commas in them.', 'Dates have no time part.'],
    intuition: 'Group the sales by day; within each day count and list the different product names.',
    construction: ['Group by sell_date.', 'Count distinct products.', 'String-aggregate distinct products in name order.', 'Order by date.'],
    processing: 'FROM activities → GROUP BY sell_date → COUNT(DISTINCT) and STRING_AGG(DISTINCT … ORDER BY) per group → SELECT → ORDER BY sell_date.',
    complexity: 'One grouping pass plus a small sort inside each group: about O(n log n).',
    mistakes: ['Forgetting DISTINCT, so repeats are counted and listed.', 'MySQL’s GROUP_CONCAT in PostgreSQL.', 'Ordering the list by something other than the name.'],
    hints: ['Does a product sold twice count twice?', 'Which function joins text from many rows?', 'Can the list be sorted inside the function?'],
    edgeCases: ['Repeated sales of one product on a day.', 'A day with a single product.', 'Empty log: empty answer.'],
    postgresNotes: ["MySQL’s GROUP_CONCAT(DISTINCT p ORDER BY p) becomes STRING_AGG(DISTINCT p, ',' ORDER BY p) in PostgreSQL; the separator is required."],
    practice: 'Also return the day’s total number of sales, repeats included.',
  },
};
