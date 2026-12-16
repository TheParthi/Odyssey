import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id from active_users
union
select user_id from archived_users
order by user_id;`;

export const activeOrArchivedUsers: SqlProblemDef = {
  id: 'active-or-archived-users',
  title: 'Every user who ever had an account',
  catalogueIds: ['tuf6'],
  interpreted: false,
  area: 14,
  concepts: ['UNION removes duplicate rows', 'UNION vs UNION ALL', 'matching column lists in a set operation', 'ORDER BY applies to the whole union'],
  tables: [
    {
      name: 'active_users',
      meaning: 'One row per account that is open today on a community recipe site.',
      columns: [{ name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The account id.' }],
    },
    {
      name: 'archived_users',
      meaning: 'One row per account moved to the archive. A reopened account can be listed here and in active_users at the same time.',
      columns: [{ name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The account id.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Account 30 was archived and later reopened, so it is in both tables and must be listed once; 10 and 20 are only active, 40 and 50 only archived.',
      rows: {
        active_users: [[10], [20], [30]],
        archived_users: [[30], [40], [50]],
      },
    },
    {
      id: 'all-reopened',
      name: 'Every archived account was reopened',
      why: 'Both tables hold exactly the same two ids, so the combined list has two ids, not four.',
      rows: {
        active_users: [[7], [8]],
        archived_users: [[8], [7]],
      },
    },
    {
      id: 'new-site',
      name: 'A site with no accounts yet',
      why: 'Both tables are empty, so the union of nothing with nothing is an empty result, not an error.',
      rows: {
        active_users: [],
        archived_users: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: { columns: ['user_id'], rows: [[10], [20], [30], [40], [50]] },
    'all-reopened': { columns: ['user_id'], rows: [[7], [8]] },
    'new-site': { columns: ['user_id'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Reads every id from the open accounts: the first half of the combined list.',
      why: 'An account that exists today has certainly existed, so all of these belong in the answer.',
      how: 'This SELECT produces one column, user_id; its column list sets the shape every other half of the UNION must match.',
      alternatives: 'select distinct user_id from active_users would de-duplicate this half alone, which is unnecessary because user_id is its key.',
      tradeoff: 'Naming the column once here also names the result column; the second half’s column name is ignored.',
      when: 'Starting any list built from two tables that hold the same kind of thing.',
    },
    {
      line: 2,
      what: 'Combines the two halves and removes rows that appear more than once.',
      why: 'A reopened account is in both tables, and the question asks for each id once.',
      how: 'UNION stacks the rows of both SELECTs, then keeps one copy of each distinct row — here, each distinct user_id. Account 30 arrives twice and leaves once.',
      alternatives: 'UNION ALL keeps every row, duplicates included; it is right when duplicates must be counted, wrong here.',
      tradeoff: 'UNION has to compare rows to find duplicates (a sort or a hash); UNION ALL skips that work but gives a different answer when the halves overlap.',
      when: 'Merging two sources into a list of distinct values.',
    },
    {
      line: 3,
      what: 'Reads every id from the archive: the second half of the combined list.',
      why: 'Archived accounts existed too, even if they are closed now.',
      how: 'One column again, of the same type as the first half, so the two halves can be stacked. Its column name does not matter; the first half’s name wins.',
      alternatives: 'Selecting two columns here, or a text column, makes PostgreSQL refuse the UNION because the halves no longer line up.',
      tradeoff: 'Set operations match columns by position, not by name, so the order of columns in each half must agree.',
      when: 'Adding a second source to a combined list.',
    },
    {
      line: 4,
      what: 'Sorts the combined, de-duplicated list by id and ends the statement.',
      why: 'Any order is accepted, but a sorted list is easier to read and to check by eye.',
      how: 'An ORDER BY after the last SELECT applies to the result of the whole UNION, not just to the second half.',
      alternatives: 'Leave the ORDER BY out; the answer is still correct because the order is not checked.',
      tradeoff: 'Sorting costs a little; without it PostgreSQL returns rows in whatever order its de-duplication left them.',
      when: 'Presenting a combined list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'UNION ALL, then DISTINCT',
      sql: `select distinct user_id
from (
  select user_id from active_users
  union all
  select user_id from archived_users
) as everyone
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'Keeps every row first, then removes duplicates with DISTINCT. That is exactly what UNION does in one step.',
      readability: 'Longer, but it shows the two steps UNION performs.',
      performance: 'PostgreSQL does the same de-duplication work either way; compare the plans to see.',
      prefer: 'The reference: one keyword says the same thing.',
    },
    {
      name: 'FULL OUTER JOIN',
      sql: `select coalesce(a.user_id, r.user_id) as user_id
from active_users a
full join archived_users r on r.user_id = a.user_id
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'Each id appears on one joined row: matched ids once, and ids from only one side with NULL on the other side, which COALESCE fills in. It works because user_id is unique within each table.',
      readability: 'Harder to read for a plain list of ids, and it depends on both columns being unique.',
      performance: 'A join instead of a de-duplication; similar on small tables.',
      prefer: 'The reference, unless you also need to know which table each id came from.',
    },
  ],
  debugging: [
    {
      name: 'UNION ALL keeps the reopened accounts twice',
      sql: `select user_id from active_users
union all
select user_id from archived_users
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-reopened'],
      what: 'No error; reopened accounts are listed twice.',
      where: 'Line 2: ALL.',
      why: 'UNION ALL never removes duplicates, and an id in both tables arrives once from each half.',
      diagnose: 'Count the rows of the answer and compare with the number of distinct ids; or look for an id that is in both tables.',
      fix: 'Use UNION.',
      prevent: 'Ask whether a value in both sources should be counted once (UNION) or every time (UNION ALL).',
    },
    {
      name: 'Halves with different numbers of columns',
      sql: `select user_id from active_users
union
select user_id, user_id from archived_users;`,
      errorPattern: 'each UNION query must have the same number of columns',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: the second SELECT has two columns.',
      why: 'A set operation stacks rows, so every half must produce rows of the same shape.',
      diagnose: 'Count the columns in each SELECT of the UNION.',
      fix: 'Select the same columns, in the same order, in every half.',
      prevent: 'Write the column list of the first half, then copy its shape to the others.',
    },
  ],
  experiments: [
    {
      name: 'UNION or UNION ALL?',
      hypothesis: 'The two differ only by the rows that are in both tables.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id from active_users
union all
select user_id from archived_users
order by user_id;`,
      why: 'Account 30 appears twice after UNION ALL; every other id appears once in both results.',
      conclusion: 'UNION ALL adds one extra row for every value the two halves share.',
      changesResult: true,
    },
    {
      name: 'Archive an account that is still open',
      hypothesis: 'Adding an active id to the archive does not change the combined list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into archived_users (user_id) values (10)'],
      why: 'Account 10 was already in the list from active_users; UNION drops the second copy.',
      conclusion: 'With UNION, a value already present cannot be added again; only a new id changes the answer.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A recipe site keeps open accounts and archived accounts in two tables. For an audit it needs one list of every account id that has ever existed.',
    statement: 'Return every user_id that appears in active_users or archived_users, each id once. Any order is accepted.',
    objective: 'Combine two tables of the same kind with UNION, and know when UNION ALL would be wrong.',
    assumptions: ['user_id is unique within each table, never NULL.', 'An id in both tables is one account.'],
    intuition: 'Stack the two lists on top of each other, then cross out repeats.',
    construction: ['Select user_id from active_users.', 'Select user_id from archived_users.', 'Join the two with UNION so repeats are removed.', 'Optionally sort the result.'],
    processing: 'Logically: run the first SELECT → run the second SELECT → stack both results → remove duplicate rows (UNION) → ORDER BY the combined result.',
    complexity: 'Reading both tables once, plus a sort or hash over all rows to remove duplicates: roughly O((a + b) log(a + b)).',
    mistakes: ['Using UNION ALL, which lists reopened accounts twice.', 'Giving the halves different numbers or types of columns.', 'Expecting an ORDER BY inside the first half to sort the whole result.'],
    hints: ['Which accounts are in both tables, and how often should they appear?', 'There are two keywords for stacking result sets; one removes repeats.', 'Does the second half need the same columns as the first?'],
    edgeCases: ['An id in both tables appears once.', 'Both tables empty: an empty result.', 'One table empty: the other table’s ids.'],
    postgresNotes: [
      'The source names the tables ActiveUsers and ArchivedUsers; unquoted identifiers in PostgreSQL fold to lower case, so Odyssey uses snake_case names (active_users, archived_users).',
      'UNION, UNION ALL, INTERSECT and EXCEPT are standard SQL and behave the same in PostgreSQL and MySQL 8 for this query.',
    ],
    practice: 'List the ids that are in both tables (accounts that were archived and reopened), using INTERSECT.',
  },
};
