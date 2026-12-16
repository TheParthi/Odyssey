import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select lower(trim(product_name)) as product_name,
       to_char(sale_date, 'YYYY-MM') as sale_date,
       count(*) as total
from sales
group by lower(trim(product_name)), to_char(sale_date, 'YYYY-MM')
order by lower(trim(product_name)), to_char(sale_date, 'YYYY-MM');`;

export const monthlySalesCleanProductNames: SqlProblemDef = {
  id: 'monthly-sales-clean-product-names',
  title: 'Monthly sales counts after cleaning messy product names',
  catalogueIds: ['lc1543'],
  interpreted: false,
  area: 10,
  concepts: [
    'normalising text with trim and lower before grouping',
    'formatting a date as YYYY-MM with to_char',
    'GROUP BY expressions, not just columns',
    'ORDER BY on the cleaned values',
  ],
  tables: [
    {
      name: 'sales',
      meaning: 'Sales typed in by hand at a farm shop’s till, so the product names are inconsistent.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'Sale number.' },
        { name: 'product_name', type: 'text', meaning: 'The product as typed by the cashier, with stray spaces and any mix of capitals.' },
        { name: 'sale_date', type: 'date', meaning: 'The day of the sale.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: "'  Mango Jam', 'mango jam ' and 'MANGO JAM' are one product; 'Honey', ' honey' and 'HONEY  ' are another. After cleaning, mango jam sells twice in January 2024 and once in February, honey twice in January and once in March, and olive oil twice in February.",
      rows: {
        sales: [
          [1, '  Mango Jam', '2024-01-05'],
          [2, 'mango jam ', '2024-01-19'],
          [3, 'MANGO JAM', '2024-02-02'],
          [4, 'Honey', '2024-01-11'],
          [5, ' honey', '2024-01-30'],
          [6, 'Olive Oil', '2024-02-14'],
          [7, 'olive oil', '2024-02-14'],
          [8, 'HONEY  ', '2024-03-01'],
        ],
      },
    },
    {
      id: 'year-and-month-edges',
      name: 'Year and month edges',
      why: 'Rice sells on 2023-12-01 and 2023-12-31 (one month), on 2024-01-01 (the next month, next year) and on 2024-12-15 (December again, a different year). Basil sells only once, a group of one row.',
      rows: {
        sales: [
          [10, 'Rice', '2023-12-31'],
          [11, ' rice', '2024-01-01'],
          [12, 'RICE', '2024-12-15'],
          [13, 'rice ', '2023-12-01'],
          [14, 'Basil', '2024-12-31'],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales',
      why: 'With no sales typed in there is nothing to count, so the answer has no rows.',
      rows: { sales: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_name', 'sale_date', 'total'],
      rows: [['honey', '2024-01', 2], ['honey', '2024-03', 1], ['mango jam', '2024-01', 2], ['mango jam', '2024-02', 1], ['olive oil', '2024-02', 2]],
    },
    'year-and-month-edges': {
      columns: ['product_name', 'sale_date', 'total'],
      rows: [['basil', '2024-12', 1], ['rice', '2023-12', 2], ['rice', '2024-01', 1], ['rice', '2024-12', 1]],
    },
    'no-sales': {
      columns: ['product_name', 'sale_date', 'total'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product name with outer spaces removed and every letter in lower case.',
      why: 'Spellings that differ only in spacing or capitals are the same product and must be reported once.',
      how: "'  Mango Jam', 'mango jam ' and 'MANGO JAM' all become 'mango jam'.",
      alternatives: 'btrim(product_name) is the same as trim; upper() would also unify case but the answer wants lower case.',
      tradeoff: 'trim only strips the ends; spaces inside a name, as in mango jam, stay as typed.',
      when: 'Grouping any hand-typed or imported text column.',
    },
    {
      line: 2,
      what: 'Turns the sale date into its year and month, written YYYY-MM.',
      why: 'Sales are counted per month, and the answer shows the month in that format.',
      how: "2024-01-05 and 2024-01-19 both become '2024-01'.",
      alternatives: "date_trunc('month', sale_date) gives the first day of the month as a timestamp instead of text.",
      tradeoff: 'to_char gives exactly the required text; date_trunc keeps a real date for further date arithmetic.',
      when: 'Monthly reports that must show a month label.',
    },
    {
      line: 3,
      what: 'Counts the sales of that product in that month.',
      why: 'total is the number of sales, and every row of sales is one sale.',
      how: "The 'mango jam' / '2024-01' group holds sales 1 and 2, so total is 2.",
      alternatives: 'count(sale_id) gives the same, because sale_id is never NULL.',
      tradeoff: 'count(*) counts rows directly and says “number of sales” most plainly.',
      when: 'Counting events per group.',
    },
    {
      line: 4,
      what: 'Reads the sales table, the only table involved.',
      why: 'Everything the report needs is in this one table.',
      how: 'The sample has eight sales of three products.',
      alternatives: 'A cleaned view or a derived table could hold the normalised names once.',
      tradeoff: 'Repeating the expressions keeps it a single drawable SELECT.',
      when: 'Single-table summaries over cleaned values.',
    },
    {
      line: 5,
      what: 'Makes one group per cleaned name and month.',
      why: 'Grouping by the raw columns would keep the messy spellings and the individual days apart.',
      how: "'Honey' and ' honey' (both January 2024) form one group of 2; 'HONEY  ' in March forms another of 1.",
      alternatives: 'group by 1, 2 refers to the first two output columns and is shorter.',
      tradeoff: 'Writing the expressions out is longer but works in every SQL dialect and in the trace.',
      when: 'Grouping by a computed value rather than a stored column.',
    },
    {
      line: 6,
      what: 'Sorts by cleaned product name, then by month, and ends the statement.',
      why: 'The question asks for product_name first and sale_date second, both ascending.',
      how: 'honey 2024-01, honey 2024-03, mango jam 2024-01, mango jam 2024-02, olive oil 2024-02.',
      alternatives: 'order by product_name, sale_date also works, because ORDER BY looks at output names first.',
      tradeoff: 'Repeating the expressions removes any doubt about which product_name is meant.',
      when: 'Ordering by values that only exist after cleaning.',
    },
  ],
  alternatives: [
    {
      name: 'Positional GROUP BY and ORDER BY',
      sql: `select lower(trim(product_name)) as product_name,
       to_char(sale_date, 'YYYY-MM') as sale_date,
       count(*) as total
from sales
group by 1, 2
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: 'The numbers 1 and 2 stand for the first two output columns, so the groups and the order are the same.',
      readability: 'Shorter, but the reader must count columns to know what is grouped.',
      performance: 'The same.',
      prefer: 'Fine in quick analysis; the written-out form in shared code.',
    },
    {
      name: 'Grouping by the full date',
      sql: `select lower(trim(product_name)) as product_name,
       to_char(sale_date, 'YYYY-MM') as month_label,
       count(*) as total
from sales
group by lower(trim(product_name)), sale_date
order by 1, 2;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-and-month-edges'],
      explanation: 'Each day becomes its own group, so mango jam on 5 and 19 January shows two rows of 1 instead of one row of 2.',
      readability: 'Looks right because the output still shows only the month.',
      performance: 'The same.',
      prefer: 'The reference: group by exactly what is shown.',
    },
  ],
  debugging: [
    {
      name: 'Lower case but no trim',
      sql: `select lower(product_name) as product_name,
       to_char(sale_date, 'YYYY-MM') as sale_date,
       count(*) as total
from sales
group by lower(product_name), to_char(sale_date, 'YYYY-MM')
order by lower(product_name), to_char(sale_date, 'YYYY-MM');`,
      errorPattern: null,
      differsOn: ['sample', 'year-and-month-edges'],
      what: 'No error, but names with leading or trailing spaces form their own groups.',
      where: '`lower(product_name)` without trim.',
      why: "' honey' and 'honey' are different strings, so they are counted separately.",
      diagnose: "Look for names that seem duplicated in the output; length(product_name) shows the hidden spaces.",
      fix: 'Apply trim inside lower, in SELECT, GROUP BY and ORDER BY.',
      prevent: 'Normalise text completely (spaces and case) before grouping by it.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select lower(trim(product_name)) as product_name,
       date_format(sale_date, '%Y-%m') as sale_date,
       count(*) as total
from sales
group by 1, 2;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`date_format(sale_date, '%Y-%m')`.",
      why: 'DATE_FORMAT is a MySQL function; PostgreSQL formats dates with to_char and its own pattern letters.',
      diagnose: 'A “function date_format(date, unknown) does not exist” error.',
      fix: "Use to_char(sale_date, 'YYYY-MM').",
      prevent: 'Translate MySQL date functions, and their % patterns, before running copied queries.',
    },
    {
      name: 'Grouped by month number, selected as text',
      sql: `select lower(trim(product_name)) as product_name,
       to_char(sale_date, 'YYYY-MM') as sale_date,
       count(*) as total
from sales
group by lower(trim(product_name)), extract(month from sale_date);`,
      errorPattern: 'column "sales\\.sale_date" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: "`to_char(sale_date, 'YYYY-MM')` in SELECT against `extract(month …)` in GROUP BY.",
      why: 'The selected expression is not the grouped one, so a group could hold several different YYYY-MM values.',
      diagnose: 'A “must appear in the GROUP BY clause or be used in an aggregate function” error.',
      fix: 'Group by the same to_char expression you select.',
      prevent: 'Copy the SELECT expression into GROUP BY exactly, or use positional GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'A messy new olive oil sale in March',
      hypothesis: "A sale typed ' Olive OIL ' on 2024-03-05 adds an olive oil row for 2024-03, not a new product.",
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (sale_id, product_name, sale_date) values (9, ' Olive OIL ', '2024-03-05')"],
      changesResult: true,
      why: "After trim and lower the name is 'olive oil', and March is a month olive oil had not sold in.",
      conclusion: 'Cleaning puts the new spelling into the existing product; only the month is new.',
    },
    {
      name: 'Sort by month first',
      hypothesis: 'Swapping the ORDER BY keys keeps the same rows but changes their order.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select lower(trim(product_name)) as product_name,
       to_char(sale_date, 'YYYY-MM') as sale_date,
       count(*) as total
from sales
group by lower(trim(product_name)), to_char(sale_date, 'YYYY-MM')
order by to_char(sale_date, 'YYYY-MM'), lower(trim(product_name));`,
      changesResult: true,
      why: 'honey 2024-03 moves from second place to last, because March comes after every January and February row.',
      conclusion: 'When order is part of the answer, the order of the ORDER BY keys matters as much as the rows.',
    },
  ],
  teaching: {
    scenario: 'A farm shop’s cashiers type product names by hand, with stray spaces and random capitals. The owner wants a clean count of sales per product per month.',
    statement: 'Return product_name (trimmed and in lower case), sale_date as the month in YYYY-MM form, and total, the number of sales of that product in that month. Order by product_name, then sale_date, both ascending.',
    objective: 'Normalise text and dates with expressions, group by those expressions, and order by them.',
    assumptions: [
      'Only leading and trailing spaces are removed; spaces inside a name are kept as typed.',
      'Names are compared after lower-casing, so capitals never split a product.',
    ],
    intuition: 'Clean each row first, as if rewriting the till roll neatly, then count the rows that now look identical.',
    construction: [
      'Clean the name with lower(trim(product_name)).',
      "Format the month with to_char(sale_date, 'YYYY-MM').",
      'Group by both expressions and count(*).',
      'Order by the cleaned name, then the month.',
    ],
    processing: 'FROM sales → compute the cleaned name and month per row → GROUP BY those expressions → COUNT(*) → SELECT → ORDER BY name, month.',
    complexity: 'One pass to clean and group, plus a sort of the groups: about O(n log n) for n sales.',
    mistakes: [
      'Forgetting trim, so names with spaces form separate groups.',
      'Grouping by the full date instead of the month.',
      'Grouping by a different month expression than the one selected.',
      'Using MySQL’s DATE_FORMAT.',
    ],
    hints: [
      "What do '  Mango Jam' and 'MANGO JAM' have in common once cleaned?",
      'Which function turns a date into the text 2024-01?',
      'Must GROUP BY use the raw column or the cleaned expression?',
    ],
    edgeCases: [
      'Leading and trailing spaces.',
      'The same month in two different years.',
      'December and January next to each other.',
      'A product sold once.',
      'No sales: empty answer.',
    ],
    postgresNotes: [
      'MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.',
      "MySQL’s DATE_FORMAT(d, '%Y-%m') is to_char(d, 'YYYY-MM') in PostgreSQL.",
      'MySQL often compares text case-insensitively by default; PostgreSQL text comparison is case-sensitive, so lower() is essential.',
    ],
    practice: 'Also report, for each cleaned product, how many different spellings the cashiers used.',
  },
};
