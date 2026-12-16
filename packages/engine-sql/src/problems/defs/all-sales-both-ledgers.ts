import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sale_id, sale_date, amount from domestic_sales
union all
select sale_id, sale_date, amount from international_sales
order by sale_id, sale_date, amount;`;

export const allSalesBothLedgers: SqlProblemDef = {
  id: 'all-sales-both-ledgers',
  title: 'Every sale from both ledgers, duplicates kept',
  catalogueIds: ['tuf43'],
  interpreted: false,
  area: 14,
  concepts: ['UNION ALL keeps every row', 'UNION would hide a real duplicate', 'ORDER BY several columns after a set operation', 'columns matched by position'],
  tables: [
    {
      name: 'domestic_sales',
      meaning: 'Sales recorded by a tea importer’s home-market ledger.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'The sale number in this ledger.' },
        { name: 'sale_date', type: 'date', meaning: 'Day of the sale.' },
        { name: 'amount', type: 'integer', meaning: 'Value of the sale, in whole currency units.' },
      ],
    },
    {
      name: 'international_sales',
      meaning: 'Sales recorded by the export ledger. Some sales were keyed into both ledgers by mistake, and the auditors want to see each copy.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'The sale number in this ledger.' },
        { name: 'sale_date', type: 'date', meaning: 'Day of the sale.' },
        { name: 'amount', type: 'integer', meaning: 'Value of the sale, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Sale 12 was keyed into both ledgers with the same date and amount, so the audit list must show it twice.',
      rows: {
        domestic_sales: [
          [11, '2026-04-02', 640],
          [12, '2026-04-03', 210],
        ],
        international_sales: [
          [12, '2026-04-03', 210],
          [13, '2026-04-05', 980],
        ],
      },
    },
    {
      id: 'same-number',
      name: 'One number, two different sales',
      why: 'Both ledgers used number 5 for different sales, so the tie on sale_id is broken by sale_date, and the tie on sale_id and date by amount.',
      rows: {
        domestic_sales: [
          [5, '2026-05-09', 300],
          [6, '2026-05-01', 120],
        ],
        international_sales: [
          [5, '2026-05-02', 450],
          [6, '2026-05-01', 90],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'Two empty ledgers',
      why: 'Neither ledger has a sale yet, so the audit list is empty.',
      rows: {
        domestic_sales: [],
        international_sales: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['sale_id', 'sale_date', 'amount'],
      rows: [
        [11, '2026-04-02', 640],
        [12, '2026-04-03', 210],
        [12, '2026-04-03', 210],
        [13, '2026-04-05', 980],
      ],
    },
    'same-number': {
      columns: ['sale_id', 'sale_date', 'amount'],
      rows: [
        [5, '2026-05-02', 450],
        [5, '2026-05-09', 300],
        [6, '2026-05-01', 90],
        [6, '2026-05-01', 120],
      ],
    },
    'no-sales': { columns: ['sale_id', 'sale_date', 'amount'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Reads every sale from the home-market ledger, in the column order the answer needs.',
      why: 'Every domestic sale belongs in the audit list.',
      how: 'Three columns — sale_id, sale_date, amount — which also become the names and order of the result’s columns.',
      alternatives: 'select * would work only while both tables keep exactly these columns in this order; naming them protects the query from a new column.',
      tradeoff: 'An explicit list is longer to type and safer to keep.',
      when: 'The first half of any combined report.',
    },
    {
      line: 2,
      what: 'Stacks the second ledger under the first and keeps every row, repeats included.',
      why: 'The auditors want each copy of a double-keyed sale, so a repeat is information, not noise.',
      how: 'UNION ALL appends rows without comparing them. Sale 12 appears once from each ledger and both copies stay.',
      alternatives: 'UNION would compare whole rows and keep one copy of sale 12, hiding exactly the mistake the audit is looking for.',
      tradeoff: 'UNION ALL is also cheaper: no sort or hash to find duplicates.',
      when: 'Combining sources where every row counts, such as logs, ledgers and event streams.',
    },
    {
      line: 3,
      what: 'Reads every sale from the export ledger, in the same column order.',
      why: 'Export sales belong in the list too.',
      how: 'The columns must match the first half by position and type: integer, date, integer.',
      alternatives: 'Listing amount before sale_date here would not fail if the types matched, it would silently put values in the wrong columns; here the types differ, so PostgreSQL refuses it.',
      tradeoff: 'Matching by position is simple but unforgiving; keep the lists side by side when writing them.',
      when: 'Adding a second source with the same shape.',
    },
    {
      line: 4,
      what: 'Sorts the combined rows by number, then date, then amount, and ends the statement.',
      why: 'The required order breaks every tie: two sales can share a number, and then a date.',
      how: 'ORDER BY after the last SELECT applies to all stacked rows. In the second dataset both number 5 rows are ordered by date, and both number 6 rows, sharing a date, by amount.',
      alternatives: 'order by 1, 2, 3 sorts by column positions and gives the same order.',
      tradeoff: 'Column names read better than positions and survive a change to the select list.',
      when: 'Any report whose order must be fully determined.',
    },
  ],
  alternatives: [
    {
      name: 'Sort by column positions',
      sql: `select sale_id, sale_date, amount from domestic_sales
union all
select sale_id, sale_date, amount from international_sales
order by 1, 2, 3;`,
      verdict: 'equivalent',
      explanation: 'Positions 1, 2 and 3 are sale_id, sale_date and amount, so the order is the same.',
      readability: 'Shorter, but a reader must count columns to know what is sorted.',
      performance: 'Identical.',
      prefer: 'The reference.',
    },
    {
      name: 'UNION instead of UNION ALL',
      sql: `select sale_id, sale_date, amount from domestic_sales
union
select sale_id, sale_date, amount from international_sales
order by sale_id, sale_date, amount;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'UNION removes the second copy of sale 12. In the second dataset no two rows are identical, so the two queries agree there.',
      readability: 'Looks almost the same, which is why this mistake is easy to miss.',
      performance: 'Slower, because it must find duplicates, and it returns a different answer.',
      prefer: 'The reference whenever duplicates must be kept.',
    },
  ],
  debugging: [
    {
      name: 'Sorting by number only',
      sql: `select sale_id, sale_date, amount from domestic_sales
union all
select sale_id, sale_date, amount from international_sales
order by sale_id;`,
      errorPattern: null,
      differsOn: ['same-number'],
      what: 'No error, and sometimes the right order by luck; when two sales share a number their order is not fixed.',
      where: 'Line 4: the ORDER BY stops after sale_id.',
      why: 'Rows that tie on every sort key may come back in any order. Here the shared numbers come back in the order the rows were stacked, which is not the required one.',
      diagnose: 'Find rows that tie on the sort keys and check whether the question says how to order them.',
      fix: 'Sort by sale_id, sale_date, amount.',
      prevent: 'Keep adding sort keys until no two different rows can tie.',
    },
    {
      name: 'Columns in a different order in the second half',
      sql: `select sale_id, sale_date, amount from domestic_sales
union all
select sale_id, amount, sale_date from international_sales;`,
      errorPattern: 'UNION types date and integer cannot be matched',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: amount and sale_date are swapped.',
      why: 'Set operations match columns by position, so the second column would mix dates with integers.',
      diagnose: 'Read the two select lists side by side, column by column.',
      fix: 'List the columns in the same order in both halves.',
      prevent: 'Copy the first half’s select list into the second and change only the table.',
    },
  ],
  experiments: [
    {
      name: 'UNION ALL against UNION',
      hypothesis: 'The two give different answers only when a whole row appears in both ledgers.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select sale_id, sale_date, amount from domestic_sales
union
select sale_id, sale_date, amount from international_sales
order by sale_id, sale_date, amount;`,
      why: 'Sale 12 is identical in both ledgers, so UNION keeps one copy and the list loses a row.',
      conclusion: 'Choose UNION ALL when each source row is a fact to be counted.',
      changesResult: true,
    },
    {
      name: 'Key the same sale in twice more',
      hypothesis: 'A new export row identical to a domestic sale adds a row to the audit list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into international_sales (sale_id, sale_date, amount) values (11, '2026-04-02', 640)"],
      why: 'UNION ALL keeps every copy, so sale 11 now appears twice.',
      conclusion: 'Each duplicate shows up, which is what an audit needs.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A tea importer’s auditors suspect some sales were keyed into both the home and the export ledger. They want one list of every recorded sale, with every copy visible.',
    statement: 'Return sale_id, sale_date and amount for every row of domestic_sales and every row of international_sales, keeping rows that appear in both, ordered by sale_id, then sale_date, then amount.',
    objective: 'Combine two tables with UNION ALL when duplicates are meaningful, and order a combined result fully.',
    assumptions: ['No column is NULL.', 'A sale number is unique within one ledger but may be reused by the other.'],
    intuition: 'Put one ledger under the other without crossing anything out, then sort.',
    construction: ['Select the three columns from domestic_sales.', 'Select the same three, in the same order, from international_sales.', 'Join them with UNION ALL.', 'Order by sale_id, sale_date, amount.'],
    processing: 'Logically: first SELECT → second SELECT → stack all rows (UNION ALL, no comparison) → ORDER BY the combined rows.',
    complexity: 'Each table read once, then one sort of all a + b rows: O((a + b) log(a + b)).',
    mistakes: ['Using UNION, which hides double-keyed sales.', 'Sorting by sale_id alone when numbers repeat across ledgers.', 'Listing the columns in a different order in one half.'],
    hints: ['Should a sale keyed into both ledgers appear once or twice?', 'Which keyword stacks rows without removing repeats?', 'What decides the order of two rows with the same sale_id?'],
    edgeCases: ['A row identical in both ledgers appears twice.', 'The same number used for different sales: ordered by date, then amount.', 'Both ledgers empty: an empty list.'],
    postgresNotes: [
      'The source names the tables DomesticSales and InternationalSales; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses snake_case names.',
      'ORDER BY after a UNION ALL may name the result columns or their positions; an expression over them (for example amount * 2) is refused in PostgreSQL unless the whole union is wrapped in a subquery.',
    ],
    practice: 'Return each sale that appears in both ledgers with the same date and amount, once, using INTERSECT.',
  },
};
