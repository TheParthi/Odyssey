import type { SqlProblemDef } from '../model.js';

const REFERENCE = `update staff
set sex = case sex when 'm' then 'f' else 'm' end;`;

const STATE = 'select id, name, sex, salary from staff order by id';

export const swapSexValues: SqlProblemDef = {
  id: 'swap-sex-values',
  title: 'Swap two values in one UPDATE',
  catalogueIds: ['lc627'],
  interpreted: false,
  area: 4,
  concepts: ['UPDATE without WHERE', 'CASE inside SET', 'every row sees the old value', 'affected-row count'],
  tables: [
    {
      name: 'staff',
      meaning: 'One row per employee. A data-entry error stored every sex value the wrong way round, and each must be flipped.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Name.' },
        { name: 'sex', type: 'text', meaning: 'Recorded as m or f.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four rows, two of each value: every m becomes f and every f becomes m, and all four rows are reported as affected.',
      rows: {
        staff: [
          [1, 'Arjun', 'm', 2500],
          [2, 'Bela', 'f', 1500],
          [3, 'Charu', 'm', 5500],
          [4, 'Dev', 'f', 500],
        ],
      },
    },
    {
      id: 'one-value',
      name: 'All the same',
      why: 'If every row holds f, every row becomes m: the statement must not depend on both values being present.',
      rows: {
        staff: [
          [5, 'Esha', 'f', 3000],
          [6, 'Faiz', 'f', 3200],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No staff',
      why: 'An UPDATE on an empty table succeeds, changes 0 rows and leaves the table empty.',
      rows: { staff: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 4, 'one-value': 2, empty: 0 } },
  expected: {
    sample: {
      columns: ['id', 'name', 'sex', 'salary'],
      rows: [
        [1, 'Arjun', 'f', 2500],
        [2, 'Bela', 'm', 1500],
        [3, 'Charu', 'f', 5500],
        [4, 'Dev', 'm', 500],
      ],
    },
    'one-value': {
      columns: ['id', 'name', 'sex', 'salary'],
      rows: [
        [5, 'Esha', 'm', 3000],
        [6, 'Faiz', 'm', 3200],
      ],
    },
    empty: { columns: ['id', 'name', 'sex', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a change to the staff table — to every row, because there is no WHERE.',
      why: 'Every row holds a wrong value, so every row must change.',
      how: 'UPDATE without WHERE touches all rows; PostgreSQL reports how many it changed.',
      alternatives: 'Two UPDATEs, one per value, need a temporary third value so the second does not undo the first.',
      tradeoff: 'One statement is simpler and leaves no window in which the data is half swapped.',
      when: 'Whole-table corrections of a systematic error.',
    },
    {
      line: 2,
      what: 'Sets each row’s sex to the other value: m becomes f, anything else becomes m.',
      why: 'A swap needs each row to look at its own old value and write the opposite.',
      how: 'In SET, `sex` on the right-hand side is the row’s value BEFORE the update, so CASE reads the old value for every row, no matter which rows were already changed.',
      alternatives: '`case when sex = \'m\' then \'f\' when sex = \'f\' then \'m\' end` lists both values explicitly.',
      tradeoff: 'The explicit form leaves an unexpected value as NULL instead of turning it into m; the short form assumes only m and f exist.',
      when: 'Mapping values to other values in place.',
    },
  ],
  alternatives: [
    {
      name: 'Both values named',
      sql: `update staff
set sex = case when sex = 'm' then 'f' when sex = 'f' then 'm' end;`,
      verdict: 'equivalent',
      explanation: 'With only m and f in the table, naming both gives the same final state.',
      readability: 'States the whole mapping.',
      performance: 'The same.',
      prefer: 'This one when other values could appear.',
    },
  ],
  debugging: [
    {
      name: 'One direction only',
      sql: `update staff
set sex = 'f'
where sex = 'm';`,
      errorPattern: null,
      differsOn: ['sample', 'one-value'],
      what: 'No error; the m rows become f but the f rows stay f — and a table of only f rows is not changed at all.',
      where: 'SET and WHERE: only one direction is written.',
      why: 'A swap has two directions; a second statement for the other one would now also flip the rows just changed.',
      diagnose: 'Count each value before and after: a swap keeps the two counts, exchanged.',
      fix: 'Use CASE in one statement.',
      prevent: 'For a swap, read each row’s old value once and write the opposite.',
    },
    {
      name: 'CASE without END',
      sql: `update staff
set sex = case sex when 'm' then 'f' else 'm';`,
      errorPattern: 'syntax error',
      what: 'PostgreSQL refuses the statement.',
      where: 'The end of the CASE expression.',
      why: 'Every CASE must be closed with END.',
      diagnose: 'A syntax error at the end of the statement often means an unclosed CASE or bracket.',
      fix: 'Add `end` before the semicolon.',
      prevent: 'Write CASE and END together, then fill in the branches.',
    },
  ],
  experiments: [
    {
      name: 'Counts before and after',
      hypothesis: 'After the swap, the number of m rows equals the old number of f rows.',
      caseId: 'sample',
      before: "select sex, count(*) as people from staff group by sex order by sex",
      after: "select sex, count(*) as people from staff group by sex order by sex",
      dataChange: ["update staff set sex = case sex when 'm' then 'f' else 'm' end"],
      why: 'The sample has two of each value, so after the swap the totals look exactly as before — although every row changed.',
      conclusion: 'Counts alone cannot prove a swap when the groups are equal in size.',
      changesResult: false,
    },
    {
      name: 'Who is m now?',
      hypothesis: 'After the swap, Bela and Dev are the m rows.',
      caseId: 'sample',
      before: "select name from staff where sex = 'm' order by name",
      after: "select name from staff where sex = 'm' order by name",
      dataChange: ["update staff set sex = case sex when 'm' then 'f' else 'm' end"],
      why: 'Arjun and Charu were m before; the swap moves them to f and Bela and Dev to m.',
      conclusion: 'Check a swap by the rows, not only by the totals.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An HR import stored every employee’s sex the wrong way round; the fix must flip every m to f and every f to m in a single statement.',
    statement: 'Write one UPDATE, with no SELECT and no temporary table, that changes every m to f and every f to m in staff.',
    objective: 'Use CASE inside SET to map each row’s old value to a new one in a single UPDATE.',
    assumptions: ['sex holds only m or f.'],
    intuition: 'Each row looks at its own old value and writes the other one; all rows read their old values, so nothing is flipped twice.',
    construction: ['UPDATE staff with no WHERE.', 'SET sex = CASE on the old value.', 'Close CASE with END.', 'Check the affected count equals the row count.'],
    processing: 'Logically: for each row of staff, evaluate CASE on the old sex value, write the result; PostgreSQL reports one affected row per row changed.',
    complexity: 'One pass over the table: O(n) row updates.',
    mistakes: ['Two separate UPDATEs that undo each other.', 'Forgetting END.', 'Adding a WHERE that skips rows.'],
    hints: ['Which value does `sex` mean on the right of SET?', 'Can one statement handle both directions?'],
    edgeCases: ['Only one value present.', 'Empty table: 0 rows affected.'],
    practice: 'Swap the salaries of employees 1 and 2 in one UPDATE.',
  },
};
