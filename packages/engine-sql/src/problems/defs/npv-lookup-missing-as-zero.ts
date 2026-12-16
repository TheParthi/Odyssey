import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select q.id, q.year, coalesce(n.npv, 0) as npv
from queries q
left join npv n on n.id = q.id and n.year = q.year
order by q.id, q.year;`;

export const npvLookupMissingAsZero: SqlProblemDef = {
  id: 'npv-lookup-missing-as-zero',
  title: 'Look up NPV values, with 0 when missing',
  catalogueIds: ['lc1421'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN on a two-column key', 'COALESCE turns a missing match into 0', 'every query row is kept exactly once'],
  tables: [
    {
      name: 'npv',
      meaning: 'Net present value of each investment project, worked out per year by a finance team.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Project number.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'The year the value was calculated for.' },
        { name: 'npv', type: 'integer', meaning: 'Net present value in thousands of rupees; it can be negative.' },
      ],
    },
    {
      name: 'queries',
      meaning: 'Project-and-year pairs an analyst asked about.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Project number asked about.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'Year asked about.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three questions find a value, including a negative one; project 9 in 2021 has a value only for 2022, and project 40 is not in the table at all, so both answer 0.',
      rows: {
        npv: [
          [7, 2021, 340],
          [7, 2022, 410],
          [9, 2022, -55],
          [12, 2020, 1200],
          [12, 2021, 980],
        ],
        queries: [
          [7, 2022],
          [9, 2021],
          [9, 2022],
          [12, 2020],
          [40, 2021],
        ],
      },
    },
    {
      id: 'zero-two-ways',
      name: 'A stored zero and a missing row',
      why: 'Project 3 in 2019 really has an NPV of 0 and project 3 in 2020 has none; both must answer 0. The id matches in both, so joining on id alone would pick up the wrong year.',
      rows: {
        npv: [
          [3, 2019, 0],
          [3, 2021, 75],
        ],
        queries: [
          [3, 2019],
          [3, 2020],
        ],
      },
    },
    {
      id: 'no-queries',
      name: 'No questions asked',
      why: 'There are NPV values but no queries, so there is nothing to answer and the result is empty.',
      rows: {
        npv: [
          [5, 2020, 150],
        ],
        queries: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'year', 'npv'],
      rows: [[7, 2022, 410], [9, 2021, 0], [9, 2022, -55], [12, 2020, 1200], [40, 2021, 0]],
    },
    'zero-two-ways': {
      columns: ['id', 'year', 'npv'],
      rows: [[3, 2019, 0], [3, 2020, 0]],
    },
    'no-queries': {
      columns: ['id', 'year', 'npv'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the asked project and year, and its NPV or 0 when none is stored.',
      why: 'Every question needs an answer, and the source treats a missing value as 0.',
      how: 'Query (9, 2021) has no matching row, so n.npv is NULL and COALESCE gives 0; query (9, 2022) gives -55.',
      alternatives: 'A CASE WHEN n.npv IS NULL THEN 0 ELSE n.npv END says the same in more words.',
      tradeoff: 'COALESCE is short and standard; MySQL’s IFNULL does not exist in PostgreSQL.',
      when: 'Filling in a default for a lookup that may find nothing.',
    },
    {
      line: 2,
      what: 'Reads the questions, calling the table `q`.',
      why: 'The answer has exactly one row per question, so the questions drive the result.',
      how: 'Five questions in the sample give five answer rows.',
      alternatives: 'Starting from npv would answer the stored values, not the questions.',
      tradeoff: 'Start from the table whose rows the answer must keep.',
      when: 'Lookups where every request needs a reply.',
    },
    {
      line: 3,
      what: 'Attaches the stored value for the same project and the same year, keeping questions with no value.',
      why: 'Both columns form the key; matching on id alone would mix up years.',
      how: 'Query (40, 2021) finds no project 40 and keeps one row of NULLs; (7, 2022) matches exactly one row, 410.',
      alternatives: 'A correlated subquery in SELECT, (select n.npv from npv n where …), also returns NULL when nothing matches.',
      tradeoff: 'The LEFT JOIN shows the missing match as a NULL row that can be inspected.',
      when: 'Joining on a composite key while keeping unmatched rows.',
    },
    {
      line: 4,
      what: 'Sorts by project then year and ends the statement.',
      why: 'Any order is accepted; key order makes the result easy to check.',
      how: 'The five answers come out from (7, 2022) to (40, 2021).',
      alternatives: 'Leaving the ORDER BY out is allowed because the order is not part of the answer.',
      tradeoff: 'A sort costs a little but makes results repeatable.',
      when: 'Presenting results a person will read.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery per question',
      sql: `select q.id, q.year,
       coalesce((select n.npv from npv n where n.id = q.id and n.year = q.year), 0) as npv
from queries q
order by q.id, q.year;`,
      verdict: 'equivalent',
      explanation: 'Looks each question up separately; the subquery returns NULL when nothing matches and COALESCE turns that into 0.',
      readability: 'Reads as “for each question, fetch its value”.',
      performance: 'One key lookup per question; fine with the primary key index.',
      prefer: 'Either; the join is more common.',
    },
    {
      name: 'Inner join',
      sql: `select q.id, q.year, n.npv
from queries q
join npv n on n.id = q.id and n.year = q.year
order by q.id, q.year;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-two-ways'],
      explanation: 'Questions with no stored value disappear instead of answering 0.',
      readability: 'Shorter.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every question must be answered.',
    },
  ],
  debugging: [
    {
      name: 'IFNULL from MySQL',
      sql: `select q.id, q.year, ifnull(n.npv, 0) as npv
from queries q
left join npv n on n.id = q.id and n.year = q.year;`,
      errorPattern: 'function ifnull\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(n.npv, 0)`.',
      why: 'IFNULL is MySQL’s name; PostgreSQL has the standard COALESCE.',
      diagnose: 'The error says function ifnull(integer, integer) does not exist.',
      fix: 'Write coalesce(n.npv, 0).',
      prevent: 'Use COALESCE everywhere: it works in both databases.',
    },
    {
      name: 'Joining on the project only',
      sql: `select q.id, q.year, coalesce(n.npv, 0) as npv
from queries q
left join npv n on n.id = q.id
order by q.id, q.year;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-two-ways'],
      what: 'No error; questions are repeated once per stored year and show values from the wrong year.',
      where: 'The ON clause compares only `id`.',
      why: 'The key is (id, year). Without the year, project 7’s question matches both of its stored years.',
      diagnose: 'There are more result rows than questions.',
      fix: 'Add `and n.year = q.year` to the ON clause.',
      prevent: 'Join on every column of a composite key, and compare the row count with the driving table.',
    },
  ],
  experiments: [
    {
      name: 'The finance team adds project 40',
      hypothesis: 'Storing a value for (40, 2021) replaces its 0 with the stored number.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into npv (id, year, npv) values (40, 2021, 620)'],
      why: 'The LEFT JOIN now finds a match, so COALESCE passes the real value through.',
      conclusion: 'COALESCE only acts when the lookup found nothing.',
      changesResult: true,
    },
    {
      name: 'Unused NPV rows',
      hypothesis: 'Adding a value nobody asked about does not change the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into npv (id, year, npv) values (12, 2023, 700)'],
      why: 'No question is about (12, 2023), and the LEFT JOIN is driven by the questions.',
      conclusion: 'Rows on the optional side of a LEFT JOIN only matter if something matches them.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A finance team keeps net present values per project and year. An analyst sends a list of project-and-year questions and needs an answer for each one, even when nothing was calculated.',
    statement: 'For every row in queries return id, year and npv: the stored NPV for that project and year, or 0 when none is stored. Any order.',
    objective: 'Use a LEFT JOIN on a two-column key and COALESCE to give missing lookups a default.',
    assumptions: ['A missing NPV is reported as 0.', '(id, year) is unique in both tables.'],
    intuition: 'Keep every question, find its value if there is one, and write 0 where the lookup came back empty.',
    construction: ['Start from queries.', 'LEFT JOIN npv on both id and year.', 'Replace NULL with 0 using COALESCE.'],
    processing: 'FROM queries → LEFT JOIN npv ON id and year → SELECT with COALESCE → ORDER BY.',
    complexity: 'One key lookup per question: about O(q) with the primary key index.',
    mistakes: ['An inner join that loses unanswered questions.', 'Joining on id alone.', 'Using IFNULL.'],
    hints: ['Which table decides how many rows the answer has?', 'What does a LEFT JOIN put in n.npv when nothing matches?'],
    edgeCases: ['A stored NPV of 0 looks the same as a missing one.', 'Negative NPVs pass through unchanged.', 'A project that exists but not for the asked year.', 'No questions: empty.'],
    postgresNotes: ['MySQL’s IFNULL(x, 0) becomes COALESCE(x, 0) in PostgreSQL.', 'MySQL’s IF(x IS NULL, 0, x) becomes CASE WHEN x IS NULL THEN 0 ELSE x END.'],
    practice: 'Return also a column saying whether the value was stored or defaulted.',
  },
};
