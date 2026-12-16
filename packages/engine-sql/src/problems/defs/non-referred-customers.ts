import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select name
from customers
where referred_by <> 2
   or referred_by is null
order by name;`;

export const nonReferredCustomers: SqlProblemDef = {
  id: 'non-referred-customers',
  title: 'Customers not referred by customer 2',
  catalogueIds: ['lc584'],
  interpreted: true,
  area: 7,
  concepts: ['NULL', 'three-valued logic', 'IS NULL', '<> and NULL'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per customer of a bakery’s loyalty scheme. A customer may have been referred by another customer.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The customer’s number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'referred_by', type: 'integer', nullable: true, meaning: 'The id of the customer who referred them — who may since have left the scheme; NULL when nobody did.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Some customers were referred by 2, some by someone else, and some by nobody — the NULL rows are the whole point.',
      rows: {
        customers: [
          [1, 'Anu', null],
          [2, 'Bala', null],
          [3, 'Charu', 1],
          [4, 'Deepa', 2],
          [5, 'Eshan', 2],
          [6, 'Fathima', 3],
        ],
      },
    },
    {
      id: 'all-by-two',
      name: 'Everyone was referred by 2',
      why: 'Every customer left in the scheme was referred by customer 2, who has since left it. Nobody qualifies, so the correct answer is empty.',
      rows: {
        customers: [
          [3, 'Charu', 2],
          [4, 'Deepa', 2],
          [5, 'Eshan', 2],
        ],
      },
    },
    {
      id: 'all-null',
      name: 'Nobody was referred',
      why: 'Every referred_by is NULL. A query that uses only `<> 2` returns nothing here, though every customer qualifies.',
      rows: {
        customers: [
          [1, 'Anu', null],
          [2, 'Bala', null],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['name'], rows: [['Anu'], ['Bala'], ['Charu'], ['Fathima']] },
    'all-by-two': { columns: ['name'], rows: [] },
    'all-null': { columns: ['name'], rows: [['Anu'], ['Bala']] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying customer’s name.',
      why: 'The question asks who, and the name is how a person reads “who”.',
      how: 'One output row per row WHERE keeps; only the `name` column.',
      alternatives: 'Return `id, name` if the names might repeat, so two different customers with the same name stay distinguishable.',
      tradeoff: 'Names are friendlier; ids are unambiguous. Here names are unique in every dataset.',
      when: 'Lists meant for a person to read.',
    },
    {
      line: 2,
      what: 'Reads every customer in the loyalty scheme.',
      why: 'The referral is recorded on the customer’s own row, so no other table is needed.',
      how: 'Produces all rows of the dataset for WHERE to judge.',
      alternatives: 'A self-join would be needed only to show the referrer’s name too.',
      tradeoff: 'No join keeps the query about exactly one thing: the referred_by value.',
      when: 'Filtering on a column of the same row.',
    },
    {
      line: 3,
      what: 'Keeps customers whose referrer is someone other than 2…',
      why: 'Customers referred by 1 or 3 were not referred by 2 and belong in the answer.',
      how: 'For a customer with a NULL referrer, `NULL <> 2` is not true and not false: it is UNKNOWN. WHERE keeps only TRUE, so on its own this line silently drops every NULL row.',
      alternatives: '`referred_by is distinct from 2` treats NULL as an ordinary value: it is TRUE for NULL, so this line and the next collapse into one.',
      tradeoff: '`<> … or … is null` spells out the NULL decision; `is distinct from` is shorter but less familiar to many readers.',
      when: 'Any “not equal” test on a nullable column — the classic place a NULL row goes missing.',
    },
    {
      line: 4,
      what: '…or who were referred by nobody.',
      why: 'A customer nobody referred was certainly not referred by 2. Without this line they vanish because of line 3’s UNKNOWN.',
      how: '`is null` is TRUE for a NULL and FALSE otherwise — never UNKNOWN. OR then makes the row TRUE: TRUE OR UNKNOWN is TRUE.',
      alternatives: '`coalesce(referred_by, 0) <> 2` replaces NULL with 0 first. It works as long as 0 is never a real customer id.',
      tradeoff: 'COALESCE relies on an invented stand-in value staying invented; IS NULL relies on nothing.',
      when: 'Whenever “no value” must count as “not that value”.',
    },
    {
      line: 5,
      what: 'Sorts by name, for readability only, and ends the statement.',
      why: 'Fixes the order so the result is easy to read. The checker does not compare row order on this problem: the same names in any order pass.',
      how: 'After SELECT, on the final rows.',
      alternatives: 'Leave it out (still accepted), or `order by id` to list them in sign-up order.',
      tradeoff: 'Either order is fine, and so is none; a sort only costs time on large results.',
      when: 'Every result a person reads; optional when only the set of rows matters, as here.',
    },
  ],
  alternatives: [
    {
      name: 'IS DISTINCT FROM',
      sql: `select name
from customers
where referred_by is distinct from 2
order by name;`,
      verdict: 'equivalent',
      explanation: '`IS DISTINCT FROM` compares as if NULL were an ordinary value: NULL is distinct from 2, so NULL rows are kept, and the result is the same on every dataset.',
      readability: 'One line instead of two, but many readers have not met the operator.',
      performance: 'No measurable difference on these tables.',
      prefer: 'Either. The reference teaches what three-valued logic does; this one is the idiom once you know it.',
    },
    {
      name: 'Only <> 2',
      sql: `select name
from customers
where referred_by <> 2
order by name;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-null'],
      explanation: 'Drops every customer whose referred_by is NULL, because `NULL <> 2` is UNKNOWN and WHERE keeps only TRUE. On the “all referred by 2” dataset there are no NULLs, so it agrees there.',
      readability: 'The most natural thing to write, and wrong.',
      performance: 'Same.',
      prefer: 'Neither — it is the bug this problem exists to teach.',
    },
  ],
  debugging: [
    {
      name: 'Testing for NULL with =',
      sql: `select name
from customers
where referred_by = null
order by name;`,
      errorPattern: null,
      differsOn: ['sample', 'all-null'],
      what: 'No error and no rows, even on the dataset where every referred_by is NULL.',
      where: 'The WHERE clause: `= null`.',
      why: 'Comparing anything with NULL using `=` gives UNKNOWN, never TRUE — including NULL = NULL.',
      diagnose: 'An empty result on data you can see has NULLs is the signature of this.',
      fix: 'Write `referred_by is null`.',
      prevent: 'Never compare with NULL using `=`, `<>` or `!=`. Use IS NULL, IS NOT NULL, or IS DISTINCT FROM.',
    },
    {
      name: 'Comparing an integer with text',
      sql: `select name
from customers
where referred_by <> 'two';`,
      errorPattern: 'invalid input syntax for type integer',
      what: 'PostgreSQL refuses to compare the integer column with that text.',
      where: 'The literal `\'two\'` in WHERE.',
      why: 'It tries to read the text as an integer, the column’s type, and cannot.',
      diagnose: 'The message names the target type and quotes the value.',
      fix: 'Use the number `2`.',
      prevent: 'Check the column type before writing a literal.',
    },
  ],
  experiments: [
    {
      name: 'See the three answers WHERE chooses between',
      hypothesis: 'For a NULL referrer, `referred_by <> 2` is neither true nor false.',
      caseId: 'sample',
      before: `select name, referred_by, referred_by <> 2 as not_two
from customers
order by id;`,
      after: `select name, referred_by, referred_by <> 2 as not_two, referred_by is null as no_referrer
from customers
order by id;`,
      why: 'PostgreSQL prints the comparison’s value for each row: true, false — or NULL, which is how UNKNOWN appears in a result.',
      conclusion: 'A comparison with NULL produces UNKNOWN, shown as NULL. IS NULL never does.',
      changesResult: true,
    },
    {
      name: 'Refer everyone',
      hypothesis: 'If the NULL referrers are set to customer 1, the `or … is null` line stops mattering.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select name
from customers
where referred_by <> 2
order by name;`,
      dataChange: ['update customers set referred_by = 1 where referred_by is null'],
      why: 'With no NULLs left, `<> 2` alone is TRUE or FALSE for every row, and its answer matches the reference’s.',
      conclusion: 'The bug exists only where NULLs do — which is why testing on clean data does not find it.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A bakery is rewarding customers that customer 2 brought in, and needs everyone else for a separate offer.',
    statement: 'Return the names of all customers who were NOT referred by the customer with id 2 — including customers nobody referred. The names may come in any order.',
    objective: 'Handle NULL in a filter: understand UNKNOWN in three-valued logic and use IS NULL.',
    assumptions: ['A NULL referred_by means nobody referred the customer.', 'Names are unique.'],
    intuition: 'There are three kinds of customer: referred by 2, referred by someone else, and referred by nobody. The query must keep the last two — and “nobody” is a NULL, which ordinary comparisons do not handle.',
    construction: [
      'Write the obvious filter `where referred_by <> 2` and run the sample.',
      'Notice Anu and Bala are missing — both have NULL.',
      'Add `or referred_by is null`.',
      'Run the all-NULL dataset to confirm.',
    ],
    processing: 'Logically: FROM reads customers → WHERE evaluates `<> 2` (TRUE, FALSE or UNKNOWN) OR `is null` (TRUE or FALSE) per row and keeps TRUE → SELECT returns names → ORDER BY sorts for display.',
    complexity: 'One pass over the table and a sort of the result. An index on referred_by would rarely help a “not equal” filter that keeps most rows.',
    mistakes: ['Forgetting NULL rows exist.', 'Writing `= null` or `<> null`.', 'Using COALESCE with a stand-in value that could become real.'],
    hints: ['What are the three possible states of referred_by?', 'Run the filter on Anu’s row in your head: what is `NULL <> 2`?', 'Which operator gives TRUE for a NULL?'],
    edgeCases: ['Every referrer NULL: everyone qualifies.', 'Every referrer 2: empty result.', 'A customer referred by 2 who is also a referrer stays excluded.'],
    practice: 'Count how many customers each referrer brought in, and include a row for “no referrer” — then decide whether that row should be there.',
  },
};
