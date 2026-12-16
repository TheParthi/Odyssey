import type { SqlProblemDef } from '../model.js';

const REFERENCE = `delete from people a
using people b
where a.email = b.email and a.id > b.id;`;

const STATE = 'select id, email from people order by id';

export const dedupeEmails: SqlProblemDef = {
  id: 'dedupe-emails',
  title: 'Delete duplicate emails, keeping the first',
  catalogueIds: ['lc196'],
  interpreted: false,
  area: 13,
  concepts: ['DELETE … USING (a self-join in a delete)', 'keeping the smallest id per group', 'affected-row count'],
  tables: [
    {
      name: 'people',
      meaning: 'Newsletter sign-ups. The same email was sometimes submitted more than once.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Sign-up number; smaller means earlier.' },
        { name: 'email', type: 'text', meaning: 'Email address, stored in lower case.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'john@example.com was submitted three times (ids 1, 3, 5); only id 1, the earliest, stays. bob@example.com appears once and is untouched. Two rows are deleted.',
      rows: {
        people: [
          [1, 'john@example.com'],
          [2, 'bob@example.com'],
          [3, 'john@example.com'],
          [5, 'john@example.com'],
        ],
      },
    },
    {
      id: 'no-duplicates',
      name: 'Nothing to remove',
      why: 'Every email is unique, so nothing is deleted and the table stays as it was.',
      rows: {
        people: [
          [7, 'a@example.com'],
          [8, 'b@example.com'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No sign-ups',
      why: 'Deleting from an empty table removes 0 rows and leaves it empty.',
      rows: { people: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 2, 'no-duplicates': 0, empty: 0 } },
  expected: {
    sample: {
      columns: ['id', 'email'],
      rows: [
        [1, 'john@example.com'],
        [2, 'bob@example.com'],
      ],
    },
    'no-duplicates': {
      columns: ['id', 'email'],
      rows: [
        [7, 'a@example.com'],
        [8, 'b@example.com'],
      ],
    },
    empty: { columns: ['id', 'email'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Deletes rows from people; the alias a names the row being considered for deletion.',
      why: 'Duplicates are removed from the table itself.',
      how: 'Only rows of a can be deleted; other tables in USING are only looked at.',
      alternatives: '`delete from people where id not in (select min(id) from people group by email)` keeps the first of each group.',
      tradeoff: 'USING expresses “there is an earlier row like me”; the subquery expresses “I am not the first of my group”.',
      when: 'Removing rows that have a better twin in the same table.',
    },
    {
      line: 2,
      what: 'Brings in the same table again as b, to compare each row with the others.',
      why: 'Whether a row is a duplicate depends on the other rows.',
      how: 'USING works like a join: a row of a is deleted if at least one row of b satisfies WHERE.',
      alternatives: 'An EXISTS subquery in WHERE does the same look-up.',
      tradeoff: 'USING is PostgreSQL syntax; EXISTS is standard SQL.',
      when: 'Deletes that depend on other rows.',
    },
    {
      line: 3,
      what: 'Deletes a row if another row has the same email and a smaller id.',
      why: 'The earliest sign-up of each email has no smaller twin, so it survives; every later one has one, so it goes.',
      how: 'Id 3 finds id 1, id 5 finds ids 1 and 3; each is deleted once. Id 1 finds no smaller id with its email.',
      alternatives: '`a.id < b.id` would keep the LATEST sign-up of each email instead.',
      tradeoff: 'Which row to keep is a business decision; the comparison direction encodes it.',
      when: 'Keeping one representative per group by a tie-breaking column.',
    },
  ],
  alternatives: [
    {
      name: 'Keep the minimum id per email',
      sql: `delete from people
where id not in (select min(id) from people group by email);`,
      verdict: 'equivalent',
      explanation: 'The subquery lists the first id of every email; every other row is deleted.',
      readability: 'Reads as “delete everything that is not the first of its email”.',
      performance: 'The subquery is computed once; fine for moderate tables.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Keeping the latest instead',
      sql: `delete from people a
using people b
where a.email = b.email and a.id < b.id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; john@example.com survives as id 5 instead of id 1.',
      where: 'WHERE: `a.id < b.id`.',
      why: 'The comparison now deletes every row that has a LATER twin, which keeps the latest.',
      diagnose: 'Check which id of a duplicated email remains.',
      fix: 'Use `a.id > b.id` to keep the smallest id.',
      prevent: 'Say aloud which row must survive, then write the comparison.',
    },
    {
      name: 'MySQL delete syntax',
      sql: `delete a from people a
join people b on a.email = b.email and a.id > b.id;`,
      errorPattern: 'syntax error at or near "a"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The start: `delete a from`.',
      why: 'PostgreSQL’s DELETE names one table after FROM and takes other tables in USING; `delete a from … join` is MySQL syntax.',
      diagnose: 'A syntax error right after DELETE suggests another dialect.',
      fix: 'Write `delete from people a using people b where …`.',
      prevent: 'Check the DELETE form of the database you are using.',
    },
  ],
  experiments: [
    {
      name: 'Which rows would go?',
      hypothesis: 'The rows to delete are exactly those with a smaller-id twin: 3 and 5.',
      caseId: 'sample',
      before: 'select id, email from people order by id',
      after: `select distinct a.id, a.email
from people a
join people b on a.email = b.email and a.id > b.id
order by a.id;`,
      why: 'Turning the delete into a SELECT shows its victims before anything is removed.',
      conclusion: 'Preview a delete with the same condition in a SELECT.',
      changesResult: true,
    },
    {
      name: 'Run it twice',
      hypothesis: 'Running the delete a second time removes nothing more.',
      caseId: 'sample',
      before: 'select id, email from people where id in (1, 2) order by id',
      after: 'select id, email from people order by id',
      dataChange: ['delete from people a using people b where a.email = b.email and a.id > b.id', 'delete from people a using people b where a.email = b.email and a.id > b.id'],
      why: 'After the first run no email repeats, so the second finds no pairs.',
      conclusion: 'A well-written clean-up can be run again safely.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A newsletter list has the same email signed up several times; the duplicates must be removed, keeping each address’s first sign-up.',
    statement: 'Write one DELETE that removes every row whose email also appears on a row with a smaller id, so that each email is left once, with its smallest id.',
    objective: 'Delete rows that depend on other rows of the same table, with DELETE … USING.',
    assumptions: ['Emails are stored in lower case.', 'A smaller id means an earlier sign-up.'],
    intuition: 'A row should go if an earlier row has the same email.',
    construction: ['Write the condition as a SELECT first and check it.', 'Turn it into DELETE … USING.', 'Check the affected count.', 'Check each email is left once.'],
    processing: 'Logically: pair each row a with every row b of the same email and smaller id; delete each a that has at least one such b; PostgreSQL reports the number deleted.',
    complexity: 'A self-join on email: about O(n log n) with an index or a hash.',
    mistakes: ['Comparing ids the wrong way and keeping the latest.', 'Using MySQL’s delete-join syntax.', 'Deleting all copies, including the first.'],
    hints: ['Which row of a group has no earlier twin?', 'What does USING add to a DELETE?'],
    edgeCases: ['An email repeated three times loses two rows.', 'No duplicates: 0 rows deleted.', 'Empty table.'],
    practice: 'Write a SELECT that shows each duplicated email and how many extra copies it had.',
  },
};
