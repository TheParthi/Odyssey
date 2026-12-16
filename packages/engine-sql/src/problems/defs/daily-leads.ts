import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select date_id, make_name,
       count(distinct lead_id) as unique_leads,
       count(distinct partner_id) as unique_partners
from daily_sales
group by date_id, make_name
order by date_id, make_name;`;

export const dailyLeads: SqlProblemDef = {
  id: 'daily-leads',
  title: 'Daily leads and partners per car make',
  catalogueIds: ['tuf67', 'lc1693'],
  interpreted: true,
  area: 9,
  concepts: ['COUNT(DISTINCT)', 'GROUP BY two columns', 'two independent distinct counts', 'grain of a result'],
  tables: [
    {
      name: 'daily_sales',
      meaning: 'One row per sale recorded by a car dealership’s CRM: which make, on which day, from which lead, through which partner. The same lead or partner can appear many times.',
      columns: [
        { name: 'date_id', type: 'date', meaning: 'The day of the sale.' },
        { name: 'make_name', type: 'text', meaning: 'The car make, such as toyota.' },
        { name: 'lead_id', type: 'integer', meaning: 'The sales lead the sale came from.' },
        { name: 'partner_id', type: 'integer', meaning: 'The partner who handled it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Repeated leads and partners within a day and make must be counted once each, and separately from each other.',
      rows: {
        daily_sales: [
          ['2026-12-08', 'toyota', 0, 1],
          ['2026-12-08', 'toyota', 1, 0],
          ['2026-12-08', 'toyota', 1, 2],
          ['2026-12-07', 'toyota', 0, 2],
          ['2026-12-07', 'toyota', 0, 1],
          ['2026-12-08', 'honda', 1, 2],
          ['2026-12-08', 'honda', 2, 1],
          ['2026-12-07', 'honda', 0, 1],
          ['2026-12-07', 'honda', 1, 2],
          ['2026-12-07', 'honda', 2, 1],
        ],
      },
    },
    {
      id: 'one-lead',
      name: 'One lead, many partners',
      why: 'Every sale comes from lead 5 through a different partner: 1 unique lead and 3 unique partners in one group.',
      rows: {
        daily_sales: [
          ['2026-12-01', 'kia', 5, 1],
          ['2026-12-01', 'kia', 5, 2],
          ['2026-12-01', 'kia', 5, 3],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales',
      why: 'No sale was recorded, so there is no day and make to report: an empty result.',
      rows: { daily_sales: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['date_id', 'make_name', 'unique_leads', 'unique_partners'],
      rows: [['2026-12-07', 'honda', 3, 2], ['2026-12-07', 'toyota', 1, 2], ['2026-12-08', 'honda', 2, 2], ['2026-12-08', 'toyota', 2, 3]],
    },
    'one-lead': {
      columns: ['date_id', 'make_name', 'unique_leads', 'unique_partners'],
      rows: [['2026-12-01', 'kia', 1, 3]],
    },
    'no-sales': {
      columns: ['date_id', 'make_name', 'unique_leads', 'unique_partners'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the day and the make that identify each group.',
      why: 'The report is per day and per make.',
      how: 'Both are grouping columns, so each has one value per group.',
      alternatives: 'Leaving out make_name and grouping by date only would add up all makes together.',
      tradeoff: 'Every column in the result’s key is also in GROUP BY.',
      when: 'Two-level summaries: per day and per category.',
    },
    {
      line: 2,
      what: 'Counts the different leads in each group.',
      why: 'A lead that produced two sales that day is still one lead.',
      how: 'COUNT(DISTINCT lead_id) removes repeated lead ids inside the group, then counts. Toyota on 2026-12-08 has leads 0, 1, 1: two unique leads.',
      alternatives: '`count(lead_id)` counts sales, not leads: 3 for that group.',
      tradeoff: 'DISTINCT gives the number of things; plain COUNT gives the number of rows.',
      when: 'Counting unique members inside each group.',
    },
    {
      line: 3,
      what: 'Counts the different partners in each group, independently of the leads.',
      why: 'The question wants both numbers on the same row.',
      how: 'Each COUNT(DISTINCT …) de-duplicates its own column. Toyota on 2026-12-08 has partners 1, 0, 2: three unique partners.',
      alternatives: '`count(distinct (lead_id, partner_id))` counts distinct pairs, a different number.',
      tradeoff: 'Two separate counts answer two questions; a pair count answers a third.',
      when: 'Several distinct counts per group.',
    },
    {
      line: 4,
      what: 'Reads every recorded sale.',
      why: 'All sales are needed to know which leads and partners appeared.',
      how: 'The ten sample rows go to grouping as they are.',
      alternatives: 'A WHERE on date_id would restrict the report to one period.',
      tradeoff: 'Filtering first makes a smaller report; this one covers everything.',
      when: 'Summaries of an event table.',
    },
    {
      line: 5,
      what: 'Makes one group per day and make.',
      why: 'Each result row describes one make on one day.',
      how: 'The sample becomes four groups: two days times two makes.',
      alternatives: 'Group by make only for a per-make total across all days.',
      tradeoff: 'More grouping columns make finer groups.',
      when: 'Breakdowns by two dimensions.',
    },
    {
      line: 6,
      what: 'Sorts by day, then make, and ends the statement.',
      why: 'A fixed order lets the report be compared line by line.',
      how: 'Days ascending; within a day, makes alphabetically.',
      alternatives: 'Sort by unique_leads descending to rank the busiest groups.',
      tradeoff: 'Chronological for reading; ranked for comparison.',
      when: 'Reports read day by day, in date order.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT without DISTINCT',
      sql: `select date_id, make_name,
       count(lead_id) as unique_leads,
       count(partner_id) as unique_partners
from daily_sales
group by date_id, make_name
order by date_id, make_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-lead'],
      explanation: 'Counts sales rows in both columns, so a repeated lead or partner is counted again.',
      readability: 'Looks right; the column names claim “unique”.',
      performance: 'Slightly cheaper, for the wrong number.',
      prefer: 'The reference.',
    },
    {
      name: 'Grouped by the column positions',
      sql: `select date_id, make_name,
       count(distinct lead_id) as unique_leads,
       count(distinct partner_id) as unique_partners
from daily_sales
group by 1, 2
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: 'PostgreSQL allows GROUP BY and ORDER BY to name output columns by position: 1 is date_id and 2 is make_name.',
      readability: 'Shorter, but easy to break by reordering the SELECT list.',
      performance: 'Same.',
      prefer: 'Names: they keep working when the SELECT list changes.',
    },
  ],
  debugging: [
    {
      name: 'Make not grouped',
      sql: `select date_id, make_name, count(distinct lead_id) as unique_leads
from daily_sales
group by date_id;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `make_name`.',
      why: 'A day has several makes; with only the day as the group, make_name has no single value.',
      diagnose: 'The message names make_name.',
      fix: 'Group by date_id, make_name.',
      prevent: 'Every non-aggregated column in SELECT belongs in GROUP BY.',
    },
    {
      name: 'DISTINCT on the whole row instead',
      sql: `select distinct date_id, make_name,
       count(lead_id) as unique_leads,
       count(partner_id) as unique_partners
from daily_sales
group by date_id, make_name
order by date_id, make_name;`,
      errorPattern: null,
      differsOn: ['sample', 'one-lead'],
      what: 'No error; the counts still include repeats.',
      where: '`select distinct` with plain COUNTs.',
      why: 'SELECT DISTINCT removes duplicate RESULT rows after counting; it does nothing to the rows inside a group.',
      diagnose: 'Check one group by hand: three toyota sales from two leads should give 2.',
      fix: 'Put DISTINCT inside each COUNT.',
      prevent: 'DISTINCT inside an aggregate de-duplicates its input; SELECT DISTINCT de-duplicates the output.',
    },
  ],
  experiments: [
    {
      name: 'Distinct pairs',
      hypothesis: 'Counting distinct (lead, partner) pairs gives a third number, different from both counts.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select date_id, make_name,
       count(distinct lead_id) as unique_leads,
       count(distinct partner_id) as unique_partners,
       count(distinct (lead_id, partner_id)) as unique_pairs
from daily_sales
group by date_id, make_name
order by date_id, make_name;`,
      why: 'Toyota on 2026-12-08 has 3 distinct pairs, 2 leads and 3 partners.',
      conclusion: 'Say exactly what is being made distinct.',
      changesResult: true,
    },
    {
      name: 'A repeat sale',
      hypothesis: 'Another honda sale on 2026-12-08 from lead 2 through partner 1 changes no count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into daily_sales (date_id, make_name, lead_id, partner_id) values ('2026-12-08', 'honda', 2, 1)"],
      why: 'Both lead 2 and partner 1 are already counted in that group.',
      conclusion: 'A DISTINCT count only moves when a new value appears.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A car dealership’s CRM records each sale with the lead it came from and the partner who handled it; sales managers want daily activity per make.',
    statement: 'For each day and car make, return the number of different leads and the number of different partners, sorted by day and then make.',
    objective: 'Group by two columns and compute two independent COUNT(DISTINCT …) per group.',
    assumptions: ['No column is NULL.', 'A sale row may repeat a lead or a partner.'],
    intuition: 'Split the sales by day and make, then count how many different leads and partners each pile contains.',
    construction: ['Group by date_id, make_name.', 'COUNT(DISTINCT lead_id).', 'COUNT(DISTINCT partner_id).', 'Sort by day and make.'],
    processing: 'Logically: FROM daily_sales → GROUP BY date_id, make_name → SELECT the keys and two distinct counts per group → ORDER BY date_id, make_name.',
    complexity: 'One grouping pass with a de-duplication per counted column: about O(n log n).',
    mistakes: ['COUNT without DISTINCT.', 'SELECT DISTINCT instead of COUNT(DISTINCT).', 'Grouping by the day only.'],
    hints: ['Toyota on 2026-12-08: how many different leads?', 'Where does DISTINCT have to go?', 'What identifies one row of the answer?'],
    edgeCases: ['A lead repeated in a group counts once.', 'One lead with many partners.', 'No sales: empty result.'],
    practice: 'Return, per make, the day on which it had the most unique leads.',
  },
};
