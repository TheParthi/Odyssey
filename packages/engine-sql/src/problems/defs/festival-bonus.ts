import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id, name,
       case when joined_year < 2024 then salary / 2 else 0 end as bonus
from staff
order by id;`;

export const festivalBonus: SqlProblemDef = {
  id: 'festival-bonus',
  title: 'Festival bonus by joining year',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf60',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 60 before that page was opened; the page turned out to pose a different task, so row 60 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 7,
  concepts: ['CASE with ELSE', 'NULL in a CASE condition', 'which branch NULL takes', 'integer arithmetic'],
  tables: [
    {
      name: 'staff',
      meaning: 'One row per person on a printing press’s staff.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in rupees (always an even number).' },
        { name: 'joined_year', type: 'integer', nullable: true, meaning: 'Year they joined; NULL where the record was lost.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two people joined before 2024 and get half a month’s salary; Ben joined in 2024 exactly and gets nothing; Dev’s joining year is unknown, so the rule cannot pay him.',
      rows: {
        staff: [
          [1, 'Ann', 40000, 2021],
          [2, 'Ben', 30000, 2024],
          [3, 'Cal', 50000, 2023],
          [4, 'Dev', 36000, null],
          [5, 'Eve', 42000, 2025],
        ],
      },
    },
    {
      id: 'all-new',
      name: 'Everyone joined recently',
      why: 'Nobody joined before 2024, so every row is still listed — with a bonus of 0. CASE labels rows; it never removes them.',
      rows: {
        staff: [
          [1, 'Fay', 30000, 2024],
          [2, 'Gus', 28000, 2025],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No staff',
      why: 'With nobody on the staff there is nothing to label, so the answer is empty.',
      rows: { staff: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'name', 'bonus'],
      rows: [
        [1, 'Ann', 20000],
        [2, 'Ben', 0],
        [3, 'Cal', 25000],
        [4, 'Dev', 0],
        [5, 'Eve', 0],
      ],
    },
    'all-new': {
      columns: ['id', 'name', 'bonus'],
      rows: [
        [1, 'Fay', 0],
        [2, 'Gus', 0],
      ],
    },
    empty: { columns: ['id', 'name', 'bonus'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each person’s id and name…',
      why: 'Payroll needs to know who receives which bonus.',
      how: 'Two columns straight from each row.',
      alternatives: 'Add `salary` so the bonus can be checked against it.',
      tradeoff: 'More columns make the result checkable; fewer keep it focused on the question.',
      when: 'Any per-person payout list.',
    },
    {
      line: 2,
      what: '…and their bonus: half a month’s salary if they joined before 2024, otherwise 0.',
      why: 'The press rewards people who have been there for at least one full festival season.',
      how: 'For Ann, 2021 < 2024 is TRUE, so she gets 40000 / 2 = 20000. For Ben, 2024 < 2024 is FALSE: ELSE, 0. For Dev, NULL < 2024 is UNKNOWN — not TRUE — so he also takes ELSE. Salaries are even, so integer division loses nothing.',
      alternatives: 'Writing the opposite test, `when joined_year >= 2024 then 0 else salary / 2`, looks the same but sends Dev’s NULL to the bonus branch.',
      tradeoff: 'Put the condition for PAYING in WHEN, so that unknown data falls to the safe ELSE.',
      when: 'Any rule where a missing value must not trigger the special case.',
    },
    {
      line: 3,
      what: 'Reads every member of staff.',
      why: 'Salary and joining year are on each person’s row.',
      how: 'Five rows in the sample, each labelled independently.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: each row carries everything its bonus needs.',
      when: 'Row-by-row calculations such as bonuses and taxes.',
    },
    {
      line: 4,
      what: 'Sorts by staff id and ends the statement.',
      why: 'A fixed order payroll can compare with its own list.',
      how: 'Applied after the bonuses are computed.',
      alternatives: '`order by bonus desc, id` lists the largest payouts first.',
      tradeoff: 'By id matches payroll’s records; by bonus is a ranking.',
      when: 'Any report checked against another list.',
    },
  ],
  alternatives: [
    {
      name: 'The opposite condition in WHEN',
      sql: `select id, name,
       case when joined_year >= 2024 then 0 else salary / 2 end as bonus
from staff
order by id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'For Dev, `NULL >= 2024` is UNKNOWN, so CASE takes ELSE and pays him 18,000 although nobody knows when he joined. The other datasets have no NULL, so they agree.',
      readability: 'Looks like the same rule turned around.',
      performance: 'Same.',
      prefer: 'The reference: unknown data should not trigger a payout.',
    },
    {
      name: 'Explicit NULL branch',
      sql: `select id, name,
       case when joined_year is null then 0
            when joined_year < 2024 then salary / 2
            else 0 end as bonus
from staff
order by id;`,
      verdict: 'equivalent',
      explanation: 'States what happens to an unknown year instead of relying on UNKNOWN falling through to ELSE.',
      readability: 'Longer, but nobody has to remember three-valued logic to read it.',
      performance: 'Same.',
      prefer: 'This one when the rule for NULL is a business decision worth stating.',
    },
  ],
  debugging: [
    {
      name: 'CASE without WHEN',
      sql: `select id, name,
       case joined_year < 2024 then salary / 2 else 0 end as bonus
from staff;`,
      errorPattern: 'syntax error at or near "then"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At the first `then`.',
      why: 'Every condition in a CASE starts with WHEN. Without it PostgreSQL reads `case joined_year < 2024` as the start of a different form of CASE and then finds THEN where it expected WHEN.',
      diagnose: 'A syntax error at THEN inside a CASE: look for a missing WHEN.',
      fix: '`case when joined_year < 2024 then …`.',
      prevent: 'CASE WHEN condition THEN value … ELSE value END — every condition gets its WHEN.',
    },
    {
      name: '2024 included',
      sql: `select id, name,
       case when joined_year <= 2024 then salary / 2 else 0 end as bonus
from staff
order by id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-new'],
      what: 'No error; people who joined in 2024 get a bonus they should not.',
      where: 'WHEN `<= 2024`.',
      why: '“Before 2024” excludes 2024 itself.',
      diagnose: 'Test someone who joined exactly in the boundary year.',
      fix: 'Use `< 2024`.',
      prevent: 'Translate “before” to `<`, “in or before” to `<=`.',
    },
  ],
  experiments: [
    {
      name: 'Leave out ELSE',
      hypothesis: 'Without ELSE, everyone who does not qualify gets NULL instead of 0.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, name,
       case when joined_year < 2024 then salary / 2 end as bonus
from staff
order by id;`,
      why: 'A CASE with no matching WHEN and no ELSE returns NULL.',
      conclusion: 'ELSE is optional, and its default is NULL — rarely what a payout list wants.',
      changesResult: true,
    },
    {
      name: 'Dev’s record is found',
      hypothesis: 'Once Dev’s joining year is known to be 2020, he gets half his salary.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update staff set joined_year = 2020 where id = 4'],
      why: '2020 < 2024 is TRUE, so Dev now takes the THEN branch: 36000 / 2 = 18000.',
      conclusion: 'The bonus follows the data each time the query runs.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A printing press pays a festival bonus of half a month’s salary to everyone who joined before 2024; for one person the joining year was lost.',
    statement: 'Return every staff member’s id, name and bonus: salary / 2 if they joined before 2024, otherwise 0. Someone with an unknown joining year gets 0. Order by id.',
    objective: 'Compute a value with CASE … ELSE and decide deliberately which branch a NULL takes.',
    assumptions: ['Salaries are even numbers.', 'An unknown joining year must not trigger the bonus.'],
    intuition: 'Ask the paying question in WHEN; everyone the question does not clearly say yes to falls to ELSE.',
    construction: ['Write `case when joined_year < 2024 then salary / 2 else 0 end`.', 'Check Ben (2024) and Dev (NULL) by hand.', 'Name the column `bonus`.', 'Sort by id.'],
    processing: 'Logically: FROM staff → SELECT evaluates the CASE on each row → ORDER BY id. No row is removed.',
    complexity: 'Constant work per row: O(n), plus the sort.',
    mistakes: ['`<=` instead of `<`.', 'Turning the condition around so NULL lands in the paying branch.', 'Leaving out ELSE and getting NULL.'],
    hints: ['Does 2024 count as before 2024?', 'Which branch does CASE take when its condition is UNKNOWN?', 'What does CASE return without ELSE?'],
    edgeCases: ['Boundary year 2024: no bonus.', 'Unknown year: no bonus.', 'Nobody qualifies: every row listed with 0.'],
    practice: 'Add a column that says why each person got their bonus: “before 2024”, “2024 or later” or “year unknown”.',
  },
};
