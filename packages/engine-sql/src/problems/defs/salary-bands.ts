import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select 'Low Salary' as category, count(*) as accounts_count
from accounts
where income < 20000
union all
select 'Average Salary', count(*)
from accounts
where income >= 20000 and income <= 50000
union all
select 'High Salary', count(*)
from accounts
where income > 50000;`;

export const salaryBands: SqlProblemDef = {
  id: 'salary-bands',
  title: 'Accounts per salary band, zeros included',
  catalogueIds: ['lc1907'],
  interpreted: false,
  area: 14,
  concepts: ['one row per fixed category with UNION ALL', 'COUNT(*) without GROUP BY always returns a row', 'inclusive band edges', 'why GROUP BY cannot show empty categories'],
  tables: [
    {
      name: 'accounts',
      meaning: 'Bank accounts with the monthly income paid into each.',
      columns: [
        { name: 'account_id', type: 'integer', primaryKey: true, meaning: 'Account number.' },
        { name: 'income', type: 'integer', meaning: 'Monthly income paid into the account, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two low incomes, one average and none high. The High Salary band must still appear, with 0.',
      rows: {
        accounts: [
          [101, 12000],
          [102, 48000],
          [103, 9500],
        ],
      },
    },
    {
      id: 'band-edges',
      name: 'Exactly on the edges',
      why: '19999 is low; 20000 and 50000 are both average because the middle band includes its edges; 50001 is high.',
      rows: {
        accounts: [
          [201, 19999],
          [202, 20000],
          [203, 50000],
          [204, 50001],
        ],
      },
    },
    {
      id: 'no-accounts',
      name: 'No accounts',
      why: 'With no accounts every band still appears, each with 0.',
      rows: { accounts: [] },
    },
  ],
  fixedRows: 3,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['category', 'accounts_count'],
      rows: [['Low Salary', 2], ['Average Salary', 1], ['High Salary', 0]],
    },
    'band-edges': {
      columns: ['category', 'accounts_count'],
      rows: [['Low Salary', 1], ['Average Salary', 2], ['High Salary', 1]],
    },
    'no-accounts': {
      columns: ['category', 'accounts_count'],
      rows: [['Low Salary', 0], ['Average Salary', 0], ['High Salary', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Makes the Low Salary row: the label and how many accounts fall in the band.',
      why: 'Each band needs a row even when it is empty, so each band gets its own query.',
      how: 'count(*) with no GROUP BY always returns one row, 0 when nothing matches.',
      alternatives: 'GROUP BY on a CASE label would drop bands with no accounts.',
      tradeoff: 'Three small queries guarantee three rows; a single grouping cannot.',
      when: 'Reports that must list every category, empty ones included.',
    },
    {
      line: 2,
      what: 'Reads the accounts for the Low Salary count.',
      why: 'Each band counts from the same table.',
      how: 'Three accounts in the sample.',
      alternatives: 'A single pass with FILTER counts all bands at once, but as columns.',
      tradeoff: 'One query per band keeps one row per band.',
      when: 'Counting a table several ways.',
    },
    {
      line: 3,
      what: 'Keeps incomes below 20000.',
      why: 'That is the Low Salary band.',
      how: '12000 and 9500 pass; 19999 would too, 20000 would not.',
      alternatives: '`income <= 19999` is the same for whole rupees.',
      tradeoff: 'Strict < 20000 also works if income ever had decimals.',
      when: 'The lower band of a banding rule.',
    },
    {
      line: 4,
      what: 'Stacks the next row under the first, keeping every row.',
      why: 'The three bands are separate rows of one result.',
      how: 'UNION ALL appends without looking for duplicates.',
      alternatives: 'UNION also works here because the labels differ, but does extra work.',
      tradeoff: 'UNION ALL is the honest choice: no duplicates are possible or wanted.',
      when: 'Combining separately computed rows.',
    },
    {
      line: 5,
      what: 'Makes the Average Salary row.',
      why: 'Column names come from the first query, so no alias is needed here.',
      how: 'Again count(*) without GROUP BY: always one row.',
      alternatives: 'Repeating `as category` and `as accounts_count` is allowed.',
      tradeoff: 'Only the first branch’s names are used.',
      when: 'Later branches of a union.',
    },
    {
      line: 6,
      what: 'Reads the accounts again for the Average count.',
      why: 'Each branch is a complete query with its own FROM.',
      how: 'The same three sample accounts are tested against a different band.',
      alternatives: 'A shared CTE would not save anything on a single table.',
      tradeoff: 'Repeating the table is simplest.',
      when: 'Independent counts over one table.',
    },
    {
      line: 7,
      what: 'Keeps incomes from 20000 to 50000, both included.',
      why: 'The middle band includes both of its edges.',
      how: '48000 passes; in the edges case 20000 and 50000 both pass.',
      alternatives: '`income between 20000 and 50000` is the same: BETWEEN includes both ends.',
      tradeoff: 'Two comparisons make the inclusive edges visible.',
      when: 'A middle band with inclusive edges.',
    },
    {
      line: 8,
      what: 'Stacks the last row under the other two.',
      why: 'High Salary is the third band.',
      how: 'UNION ALL again appends the row as it is.',
      alternatives: 'UNION would give the same three rows here.',
      tradeoff: 'UNION ALL avoids a pointless duplicate check.',
      when: 'Adding one more category row.',
    },
    {
      line: 9,
      what: 'Makes the High Salary row.',
      why: 'Even with no high incomes the row must appear with 0.',
      how: 'In the sample nothing passes, and count(*) still returns 0.',
      alternatives: 'GROUP BY would produce no High Salary row at all in that situation.',
      tradeoff: 'This is the reason for one query per band.',
      when: 'Making empty categories visible.',
    },
    {
      line: 10,
      what: 'Reads the accounts for the High Salary count.',
      why: 'The last band counts from the same table.',
      how: 'All three sample accounts are tested and none passes.',
      alternatives: 'No join is needed for any band.',
      tradeoff: 'A plain single-table count.',
      when: 'The last branch of a fixed-category report.',
    },
    {
      line: 11,
      what: 'Keeps incomes above 50000 and ends the statement.',
      why: 'That is the High Salary band.',
      how: '50001 passes; 50000 does not, because it belongs to the middle band.',
      alternatives: '`income >= 50001` is the same for whole rupees.',
      tradeoff: 'Strict > 50000 mirrors the middle band’s edge exactly.',
      when: 'The upper band of a banding rule.',
    },
  ],
  alternatives: [
    {
      name: 'A fixed list of bands, LEFT JOINed',
      sql: `select b.category, count(a.account_id) as accounts_count
from (values ('Low Salary', 0, 19999), ('Average Salary', 20000, 50000), ('High Salary', 50001, 2147483647)) b(category, low, high)
left join accounts a on a.income between b.low and b.high
group by b.category;`,
      verdict: 'equivalent',
      explanation: 'The VALUES list supplies all three bands, and the LEFT JOIN keeps a band even when no account matches; count(a.account_id) then gives 0.',
      readability: 'The bands are data, so adding a fourth is one more line.',
      performance: 'One pass over accounts per band, like the union.',
      prefer: 'This when the band list is long or changes; it assumes whole-rupee incomes ≥ 0.',
    },
    {
      name: 'GROUP BY a CASE label',
      sql: `select case when income < 20000 then 'Low Salary'
            when income <= 50000 then 'Average Salary'
            else 'High Salary' end as category,
       count(*) as accounts_count
from accounts
group by 1;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-accounts'],
      explanation: 'Groups exist only for labels that some account has, so High Salary is missing from the sample and every band is missing when there are no accounts.',
      readability: 'Compact and natural.',
      performance: 'One pass.',
      prefer: 'The reference: the question requires every band.',
    },
  ],
  debugging: [
    {
      name: 'Overlapping band edges',
      sql: `select 'Low Salary' as category, count(*) as accounts_count
from accounts
where income <= 20000
union all
select 'Average Salary', count(*)
from accounts
where income between 20000 and 50000
union all
select 'High Salary', count(*)
from accounts
where income >= 50000;`,
      errorPattern: null,
      differsOn: ['band-edges'],
      what: 'No error; incomes of exactly 20000 or 50000 are counted in two bands.',
      where: '`<= 20000` and `>= 50000` overlap the middle band’s inclusive edges.',
      why: 'Each edge value belongs to exactly one band; here it falls into two.',
      diagnose: 'The three counts add up to more than the number of accounts.',
      fix: 'Use `< 20000` and `> 50000` for the outer bands.',
      prevent: 'Check that the band counts always sum to the total.',
    },
    {
      name: 'Text labels in double quotes',
      sql: `select "Low Salary" as category, count(*) as accounts_count
from accounts
where income < 20000;`,
      errorPattern: 'column "Low Salary" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Low Salary"`.',
      why: 'Double quotes name a column in PostgreSQL; a text value needs single quotes.',
      diagnose: 'A “column does not exist” error naming the label.',
      fix: "Write 'Low Salary'.",
      prevent: 'Single quotes for values, double quotes only for names.',
    },
  ],
  experiments: [
    {
      name: 'A large salary arrives',
      hypothesis: 'Adding an account with 75000 turns High Salary from 0 into 1 and leaves the other bands alone.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into accounts (account_id, income) values (104, 75000)'],
      why: '75000 is above 50000, so only the third branch counts it.',
      conclusion: 'Each account is counted in exactly one band.',
      changesResult: true,
    },
    {
      name: 'See which bands GROUP BY can produce',
      hypothesis: 'Grouping by a CASE label on the sample shows only the two bands that have accounts.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select case when income < 20000 then 'Low Salary'
            when income <= 50000 then 'Average Salary'
            else 'High Salary' end as category,
       count(*) as accounts_count
from accounts
group by 1;`,
      why: 'GROUP BY makes groups from existing rows; no account produces the High Salary label.',
      conclusion: 'Categories that must always appear have to come from somewhere other than the data.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bank’s monthly report shows how many accounts fall into each of three income bands, and the report layout always has all three lines.',
    statement: "Return category and accounts_count with exactly three rows: 'Low Salary' (income below 20000), 'Average Salary' (20000 to 50000, both included) and 'High Salary' (above 50000). A band with no accounts shows 0. Any order is accepted.",
    objective: 'Produce a row for every fixed category, including empty ones, using COUNT(*) without GROUP BY in each branch of a UNION ALL.',
    assumptions: ['Incomes are whole rupees and not negative.', 'The three labels are spelt exactly as given.'],
    intuition: 'Count each band with its own query — such a count always returns a row — and stack the three rows.',
    construction: ['Write one count per band with its WHERE condition.', 'Label each with its band name.', 'Join the three with UNION ALL.'],
    processing: 'Branch 1: FROM accounts → WHERE low → COUNT(*). Branch 2: … average … Branch 3: … high … Then UNION ALL stacks the three single rows.',
    complexity: 'Three passes over accounts: O(3n), still linear.',
    mistakes: ['GROUP BY a CASE label, which loses empty bands.', 'Overlapping band edges.', 'Double quotes around a label.'],
    hints: ['Can GROUP BY produce a group that has no rows?', 'How many rows does count(*) without GROUP BY return?', 'Which band owns 20000 and 50000?'],
    edgeCases: ['A band with no accounts.', 'Incomes exactly 20000 and 50000.', 'No accounts at all: three rows of 0.'],
    postgresNotes: ['Both databases need a source of category names for empty bands: UNION ALL of counts, or a VALUES list joined to the data.'],
    practice: 'Add a fourth band, Very High Salary, for incomes above 200000, and move the upper edge of High Salary to match.',
  },
};
