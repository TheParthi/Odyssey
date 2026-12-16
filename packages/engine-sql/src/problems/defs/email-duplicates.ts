import type { SqlProblemDef } from '../model.js';

export const emailDuplicates: SqlProblemDef = {
  id: 'email-duplicates',
  title: 'Email duplicates',
  catalogueIds: ['lc182'],
  interpreted: true,
  area: 10,
  concepts: ['GROUP BY', 'HAVING', 'COUNT(*)', 'grouping vs self-join'],
  tables: [
    {
      name: 'signups',
      meaning: 'One row per account created on a newsletter site.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The account’s number.' },
        { name: 'email', type: 'text', meaning: 'The address given at sign-up. Every account has one: the column is never NULL.' },
        { name: 'signed_up_on', type: 'date', meaning: 'The day the account was created.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two addresses are reused — one twice, one three times — and the rest appear once.',
      rows: {
        signups: [
          [1, 'asha@example.com', '2026-01-04'],
          [2, 'ben@example.com', '2026-01-05'],
          [3, 'asha@example.com', '2026-01-09'],
          [4, 'chen@example.com', '2026-01-11'],
          [5, 'dev@example.com', '2026-01-12'],
          [6, 'chen@example.com', '2026-01-15'],
          [7, 'chen@example.com', '2026-01-20'],
        ],
      },
    },
    {
      id: 'no-duplicates',
      name: 'No address reused',
      why: 'Every address appears once, so the correct answer is an empty result — not an error and not a row of zeros.',
      rows: {
        signups: [
          [1, 'asha@example.com', '2026-02-01'],
          [2, 'ben@example.com', '2026-02-02'],
          [3, 'chen@example.com', '2026-02-03'],
        ],
      },
    },
    {
      id: 'letter-case',
      name: 'Same letters, different case',
      why: 'asha appears once in lower case and once in capitals. Comparison is exact, so those are two different addresses; only ben, used three times, is a duplicate.',
      rows: {
        signups: [
          [1, 'asha@example.com', '2026-03-01'],
          [2, 'ASHA@example.com', '2026-03-02'],
          [3, 'ben@example.com', '2026-03-03'],
          [4, 'ben@example.com', '2026-03-04'],
          [5, 'ben@example.com', '2026-03-05'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: `select email
from signups
group by email
having count(*) > 1
order by email;`,
  expected: {
    sample: { columns: ['email'], rows: [['asha@example.com'], ['chen@example.com']] },
    'no-duplicates': { columns: ['email'], rows: [] },
    'letter-case': { columns: ['email'], rows: [['ben@example.com']] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns one column, the email address, for every group that survives HAVING.',
      why: 'The question asks which addresses are reused — the address itself is the answer, not the accounts that share it.',
      how: 'After grouping there is one row per distinct address, so `email` is a single value per row and may be selected; `id` could not be, because a group holds several ids.',
      alternatives: 'Select `email, count(*) as uses` to also show how often each address is reused; or select the ids with `string_agg(id::text, \', \')`.',
      tradeoff: 'Adding the count makes the answer more informative but changes its shape, and a caller expecting one column would break. Return exactly what was asked.',
      when: 'Whenever the grouping key is the answer — “which customers”, “which products”, “which addresses”.',
    },
    {
      line: 2,
      what: 'Reads every row of `signups`.',
      why: 'All the evidence about which address was used by which account is in this one table.',
      how: 'FROM is logically first: every later clause sees the rows it produces — here, all seven accounts in the sample.',
      alternatives: 'A self-join (`signups a join signups b on a.email = b.email and a.id <> b.id`) finds the same addresses by pairing accounts.',
      tradeoff: 'The self-join pairs every account with every other that shares its address — n² pairs for an address used n times — and needs DISTINCT to undo that. Grouping looks at each row once.',
      when: 'One table holding everything the question needs.',
    },
    {
      line: 3,
      what: 'Puts rows with the same address into one group.',
      why: 'A duplicate is a property of an address across several rows; grouping is how SQL turns “rows” into “one row per address”.',
      how: 'Each distinct email becomes one group holding all its accounts: in the sample, asha has 2 rows, chen 3, ben and dev 1 each. Values are compared exactly, so `ASHA@…` and `asha@…` are separate groups.',
      alternatives: '`select distinct email` gives the same set of addresses but cannot count them, so it cannot tell reused from unique.',
      tradeoff: 'GROUP BY carries the counting with it; DISTINCT only deduplicates. Use DISTINCT when you only need the unique values.',
      when: 'Any “per address / per customer / per day” question.',
    },
    {
      line: 4,
      what: 'Keeps only the groups that hold more than one account.',
      why: 'That is the definition of a duplicate here: used by more than one account.',
      how: 'HAVING is evaluated once per group, after the groups are formed, so it can use COUNT(*). WHERE could not: when WHERE runs there are no groups to count yet.',
      alternatives: '`having count(email) > 1` or `having count(id) > 1` give the same answer, because neither column is ever NULL here; `having count(distinct id) > 1` is equivalent because ids are unique.',
      tradeoff: 'COUNT(*) counts rows and is the plainest statement of “more than one account”. COUNT(column) counts non-NULL values — it only behaves differently when the column can be NULL.',
      when: 'Filtering on an aggregate: groups with more than n members, totals above a threshold.',
    },
    {
      line: 5,
      what: 'Sorts the surviving addresses alphabetically, for readability only. The semicolon ends the statement.',
      why: 'An alphabetical list is easier to read and to compare by eye. The checker does not look at row order on this problem: the same addresses in any order pass.',
      how: 'ORDER BY is applied after SELECT, so it sorts the final rows; ascending is the default. The semicolon tells the client where this statement stops — Odyssey runs one statement at a time.',
      alternatives: 'Leave the line out (the answer is still accepted); `order by email desc` for reverse order; `order by count(*) desc` to list the most reused address first.',
      tradeoff: 'Sorting costs a sort step on large results; when nobody reads the order, as in a merge job, leaving it out is cheaper and equally correct.',
      when: 'Whenever a person reads the result. Skip it when only the set of rows matters, as it does here.',
    },
  ],
  alternatives: [
    {
      name: 'Self-join with DISTINCT',
      sql: `select distinct a.email
from signups a
join signups b on a.email = b.email and a.id <> b.id
order by a.email;`,
      verdict: 'equivalent',
      explanation: 'Pairs each account with every other account that has the same address; an address with no partner never appears, and DISTINCT collapses the pairs back to one row per address. Same rows on every case.',
      readability: 'Harder to read: the question is about counts, and this answer is about pairs.',
      performance: 'An address used n times produces n×(n−1) pairs before DISTINCT removes them; grouping reads each row once.',
      prefer: 'The reference. A self-join is the right tool when you need the pairs themselves.',
    },
    {
      name: 'Count in a derived table, filter outside',
      sql: `select email
from (
  select email, count(*) as uses
  from signups
  group by email
) as per_address
where uses > 1
order by email;`,
      verdict: 'equivalent',
      explanation: 'The inner query makes one row per address with its count; the outer WHERE keeps the ones above 1. HAVING is exactly this, written in one step — same rows on every case.',
      readability: 'Longer, but it shows the per-address counts as a table you can run on its own while debugging.',
      performance: 'PostgreSQL flattens the derived table and plans it the same way as the reference.',
      prefer: 'The reference; the derived table is useful when the count is needed again, for example to also return it.',
    },
    {
      name: 'Folding letter case with lower()',
      sql: `select lower(email) as email
from signups
group by lower(email)
having count(*) > 1
order by 1;`,
      verdict: 'differs',
      differsOn: ['letter-case'],
      explanation: 'On the “letter case” case this also reports asha, because `lower()` turns `ASHA@example.com` into the lower-case address before grouping. On the other cases every address is already lower case, so it agrees — which is how a case-folding rule slips in unnoticed.',
      readability: 'Clear about its intent, if case-insensitive matching is what you want.',
      performance: 'Grouping on an expression cannot use a plain index on `email`; it would need an index on `lower(email)`.',
      prefer: 'The reference for this question, which compares addresses exactly. Fold case only when the rules say addresses are case-insensitive.',
    },
  ],
  debugging: [
    {
      name: 'Counting in WHERE',
      sql: `select email
from signups
where count(*) > 1
group by email;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement before reading a single row.',
      where: 'The WHERE clause — PostgreSQL points at `count(*)`.',
      why: 'WHERE runs on individual rows, before any groups exist, so there is nothing to count yet.',
      diagnose: 'An aggregate in an error message plus a WHERE clause is almost always this. Ask: is my condition about one row, or about a group?',
      fix: 'Move the condition to HAVING, after GROUP BY.',
      prevent: 'Conditions about single rows go in WHERE; conditions about groups (anything with COUNT, SUM, AVG, MIN, MAX) go in HAVING.',
    },
    {
      name: 'Selecting a column that is not grouped',
      sql: `select id, email
from signups
group by email
having count(*) > 1;`,
      errorPattern: 'column "signups.id" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses to return `id`.',
      where: 'The SELECT list — the `id` column.',
      why: 'A group of three accounts has three ids. One output row cannot hold three values, and PostgreSQL will not pick one for you.',
      diagnose: 'Read the column the message names and ask how many values it has per group.',
      fix: 'Remove it, group by it as well, or aggregate it: `min(id)`, `count(id)`, `string_agg(id::text, \', \')`.',
      prevent: 'Everything in SELECT after GROUP BY must be a grouping key or an aggregate.',
    },
    {
      name: 'Counting distinct emails inside an email group',
      sql: `select email
from signups
group by email
having count(distinct email) > 1
order by email;`,
      errorPattern: null,
      differsOn: ['sample', 'letter-case'],
      what: 'No error, and no rows — on every case.',
      where: 'The HAVING clause: `count(distinct email)`.',
      why: 'Every row in a group has the same email — that is what grouping by email means — so the number of DIFFERENT emails in a group is always 1, and `1 > 1` is never true.',
      diagnose: 'An empty result where you expected rows: select the aggregate itself (`select email, count(distinct email) … group by email`) and look at the numbers it produces.',
      fix: 'Count the accounts, not the addresses: `count(*)` or `count(distinct id)`.',
      prevent: 'Ask what varies inside one group. Counting distinct values of the grouping key always gives 1.',
    },
  ],
  experiments: [
    {
      name: 'Fold letter case',
      hypothesis: 'Grouping on `lower(email)` instead of `email` merges the two spellings of asha’s address and makes it a duplicate.',
      caseId: 'letter-case',
      before: `select email
from signups
group by email
having count(*) > 1
order by email;`,
      after: `select lower(email) as email
from signups
group by lower(email)
having count(*) > 1
order by 1;`,
      why: 'GROUP BY compares the exact strings. `asha@example.com` and `ASHA@example.com` are different strings, so they form two groups of one; after `lower()` they are the same string and form one group of two.',
      conclusion: 'What counts as “the same value” is decided by the grouping expression. Change the expression and you change the question.',
      changesResult: true,
    },
    {
      name: 'Add a third reuse of an address',
      hypothesis: 'Adding another account with ben’s address turns ben into a duplicate.',
      caseId: 'sample',
      before: `select email
from signups
group by email
having count(*) > 1
order by email;`,
      after: `select email
from signups
group by email
having count(*) > 1
order by email;`,
      dataChange: [`insert into signups (id, email, signed_up_on) values (8, 'ben@example.com', '2026-01-25')`],
      why: 'ben’s group grows from one account to two, which now passes `count(*) > 1`.',
      conclusion: 'The query is about the data, not the sample: the same SQL gives a different answer when the rows change.',
      changesResult: true,
    },
    {
      name: 'COUNT(*), COUNT(id) or COUNT(email)?',
      hypothesis: 'Because neither `id` nor `email` is ever NULL, counting rows, ids or emails gives the same answer.',
      caseId: 'sample',
      before: `select email
from signups
group by email
having count(*) > 1
order by email;`,
      after: `select email
from signups
group by email
having count(email) > 1
order by email;`,
      why: 'COUNT(*) counts rows; COUNT(column) counts the rows where that column is not NULL. When the column is never NULL, the two numbers are equal in every group.',
      conclusion: 'Same rows. The argument of COUNT only matters when NULLs are possible — here the schema rules them out.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A newsletter site wants to merge accounts that were created twice with the same address, and needs the list of reused addresses first.',
    statement: 'Given the signups table, list every email address that was used by more than one account. Every account has an email, and addresses are compared exactly as written. Return each reused address once; the rows may come in any order.',
    objective: 'Group rows by a value, filter the groups with HAVING, and see why grouping beats pairing rows for a counting question.',
    assumptions: ['`id` is unique.', 'Every account has an email: the column is never NULL.', 'Email comparison is exact: letter case is not folded.', 'Row order is not checked.'],
    intuition: 'A duplicate is not a property of a row; it is a property of an address across rows. So first make one row per address, then keep the addresses with more than one account behind them.',
    construction: [
      'Start from all rows: `select * from signups`.',
      'Make one row per address: `group by email` — now only `email` and aggregates can be selected.',
      'Count each group and keep the big ones: `having count(*) > 1`.',
      'Run it on the “letter case” case and check that the two spellings of asha stay apart.',
      'Optionally sort the result with `order by email` so it is easy to read; any order is accepted.',
    ],
    processing: 'Logically: FROM reads signups → GROUP BY forms one group per address → HAVING keeps groups of two or more → SELECT returns the address → ORDER BY sorts for display. The engine may physically do this differently — the plan below shows what it actually did.',
    complexity: 'One pass to group (by hashing or sorting the emails) plus, if you keep ORDER BY, a sort of the surviving addresses: roughly O(n log n) for n accounts. The plan shows which grouping strategy PostgreSQL chose.',
    mistakes: [
      'Putting `count(*) > 1` in WHERE.',
      'Selecting `id` alongside a grouped email.',
      'Counting `distinct email` inside a group of one email, which is always 1.',
      'Folding case with `lower()` when the question compares addresses exactly.',
    ],
    hints: [
      'What is one row of the answer — an account, or an address?',
      'Which clause can see how many accounts share an address?',
      'Run your query on the “letter case” case. Are `asha@…` and `ASHA@…` the same address here?',
    ],
    edgeCases: ['No address reused: the result is empty.', 'An address used three times appears once in the result.', 'Addresses that differ only in letter case are different addresses.'],
    practice: 'Without looking at the reference, list every sign-up DATE on which more than one account was created, with how many were created that day.',
  },
};
