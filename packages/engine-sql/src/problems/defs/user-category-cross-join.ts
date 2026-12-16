import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id, u.name, c.category_id, c.category
from users u
cross join categories c
order by u.user_id, c.category_id;`;

export const userCategoryCrossJoin: SqlProblemDef = {
  id: 'user-category-cross-join',
  title: 'Every user with every category',
  catalogueIds: ['tuf91'],
  interpreted: false,
  area: 11,
  concepts: ['CROSS JOIN', 'Cartesian product', 'row count = users × categories', 'an empty side empties the result'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per shopper registered on a craft-supplies marketplace.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Shopper number.' },
        { name: 'name', type: 'text', meaning: 'The shopper’s display name.' },
      ],
    },
    {
      name: 'categories',
      meaning: 'One row per product category the marketplace sells.',
      columns: [
        { name: 'category_id', type: 'integer', primaryKey: true, meaning: 'Category number.' },
        { name: 'category', type: 'text', meaning: 'The category’s name.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three shoppers and two categories: exactly 3 × 2 = 6 pairs, each shopper appearing once with each category.',
      rows: {
        users: [
          [1, 'Lina'],
          [2, 'Oren'],
          [3, 'Pia'],
        ],
        categories: [
          [1, 'Yarn'],
          [2, 'Paper'],
        ],
      },
    },
    {
      id: 'one-each',
      name: 'One shopper, one category',
      why: 'The smallest non-empty product, 1 × 1 = 1. The ids happen to be equal, which shows why a join on matching ids is not the same thing.',
      rows: {
        users: [[1, 'Lina']],
        categories: [[1, 'Yarn']],
      },
    },
    {
      id: 'no-categories',
      name: 'No categories yet',
      why: 'Two shoppers times zero categories is zero pairs: the shoppers are not listed on their own with blanks.',
      rows: {
        users: [
          [1, 'Lina'],
          [2, 'Oren'],
        ],
        categories: [],
      },
    },
    {
      id: 'no-users',
      name: 'No shoppers yet',
      why: 'The other side empty: zero shoppers times two categories is still zero pairs.',
      rows: {
        users: [],
        categories: [
          [1, 'Yarn'],
          [2, 'Paper'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'name', 'category_id', 'category'],
      rows: [
        [1, 'Lina', 1, 'Yarn'],
        [1, 'Lina', 2, 'Paper'],
        [2, 'Oren', 1, 'Yarn'],
        [2, 'Oren', 2, 'Paper'],
        [3, 'Pia', 1, 'Yarn'],
        [3, 'Pia', 2, 'Paper'],
      ],
    },
    'one-each': { columns: ['user_id', 'name', 'category_id', 'category'], rows: [[1, 'Lina', 1, 'Yarn']] },
    'no-categories': { columns: ['user_id', 'name', 'category_id', 'category'], rows: [] },
    'no-users': { columns: ['user_id', 'name', 'category_id', 'category'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the four columns asked for: the shopper’s id and name, then the category’s id and name.',
      why: 'Each output row is one possible shopper–category pair, identified on both sides.',
      how: 'Each column is qualified with its table alias (u. or c.) so a reader sees at once which side it comes from, even though no name is shared here.',
      alternatives: '`select u.*, c.*` returns the same four columns in the same order, but silently changes if either table gains a column.',
      tradeoff: 'Listing columns is a little longer but fixes the output’s shape; `*` is shorter but fragile.',
      when: 'Every query whose output is read by a person or another program — which is every query.',
    },
    {
      line: 2,
      what: 'Reads every shopper, calling the table u.',
      why: 'Every shopper must appear with every category, so all of users is needed.',
      how: 'Three shoppers in the sample. The alias u is used in the SELECT list and in ORDER BY.',
      alternatives: 'Starting from categories instead (`from categories c cross join users u`) gives the same set of pairs.',
      tradeoff: 'For a cross join the table order changes neither which pairs exist nor their number; it only affects how you think about the list.',
      when: 'Building any “every A with every B” grid.',
    },
    {
      line: 3,
      what: 'Pairs each shopper with each category, with no condition at all.',
      why: 'The question wants all possible combinations, whether or not a shopper ever bought from that category.',
      how: 'CROSS JOIN has no ON: each of the 3 shoppers meets each of the 2 categories, giving 6 rows. If either table is empty, there is nothing to pair and the result is empty.',
      alternatives: '`from users u, categories c` (a comma join) or `join categories c on true` produce the same rows.',
      tradeoff: 'CROSS JOIN states openly that the product is intended; a comma join looks the same as a join whose condition was forgotten.',
      when: 'Calendars of every day × every room, default preferences for every user, test grids — any full combination list.',
    },
    {
      line: 4,
      what: 'Sorts by shopper, then by category, and ends the statement.',
      why: 'The task accepts any order, but a fixed order makes the list easy to scan and the result repeatable.',
      how: 'Rows are sorted on user_id first; category_id decides only between rows with the same user_id.',
      alternatives: '`order by c.category_id, u.user_id` groups the list by category instead; leaving ORDER BY out is also a correct answer here.',
      tradeoff: 'Sorting costs a little work on a big product; leaving it out lets PostgreSQL return rows in whatever order is cheapest, which may vary.',
      when: 'Any list a person will read, or whose output you compare between runs.',
    },
  ],
  alternatives: [
    {
      name: 'Inner join on a condition that is always true',
      sql: `select u.user_id, u.name, c.category_id, c.category
from users u
join categories c on true
order by u.user_id, c.category_id;`,
      verdict: 'equivalent',
      explanation: 'An inner join keeps every pair for which ON is TRUE. With `on true` that is every pair — exactly a cross join, on every case.',
      readability: 'Works, but makes the reader check the condition to discover that there is none.',
      performance: 'PostgreSQL plans it the same way as CROSS JOIN.',
      prefer: 'The reference; CROSS JOIN says the same thing in its own name.',
    },
    {
      name: 'Joining on matching ids',
      sql: `select u.user_id, u.name, c.category_id, c.category
from users u
join categories c on c.category_id = u.user_id
order by u.user_id, c.category_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Keeps only pairs whose two ids happen to be equal: 2 rows in the sample instead of 6. It agrees on one-each only by coincidence (both ids are 1), and on the empty cases because both give nothing.',
      readability: 'Looks like a normal join, but user ids and category ids mean unrelated things, so the condition pairs strangers.',
      performance: 'Fewer rows, but the wrong ones.',
      prefer: 'The reference. Join on a condition only when the two columns refer to the same thing.',
    },
  ],
  debugging: [
    {
      name: 'An alias used but never declared',
      sql: `select u.user_id, u.name, c.category_id, c.category
from users u
cross join categories
order by u.user_id, c.category_id;`,
      errorPattern: 'missing FROM-clause entry for table "c"',
      what: 'PostgreSQL rejects the query.',
      where: 'The `c.` references in SELECT and ORDER BY — the alias c was never given to categories.',
      why: 'An alias exists only if FROM declares it. Here the table is just `categories`, so `c` names nothing.',
      diagnose: 'The message names the missing alias; look at FROM and check that every alias you use is declared there.',
      fix: '`cross join categories c`, or write `categories.` instead of `c.`.',
      prevent: 'Write the FROM clause, with aliases, before the SELECT list.',
    },
    {
      name: 'LEFT JOIN on true instead of CROSS JOIN',
      sql: `select u.user_id, u.name, c.category_id, c.category
from users u
left join categories c on true
order by u.user_id, c.category_id;`,
      errorPattern: null,
      differsOn: ['no-categories'],
      what: 'No error, and the same rows on most cases — but with no categories each shopper still appears once, with NULL category columns.',
      where: '`left join … on true`.',
      why: 'A LEFT JOIN keeps every left row even when nothing on the right matches, padding it with NULLs. With categories present every shopper matches, so it looks like a cross join until the right side is empty.',
      diagnose: 'Test with an empty categories table: a true product returns 0 rows; this returns one row per shopper.',
      fix: 'Use `cross join categories c`.',
      prevent: 'Predict the row count as users × categories, and check it on a case where one side is empty.',
    },
  ],
  experiments: [
    {
      name: 'Swap the tables',
      hypothesis: 'Starting from categories instead of users produces the same pairs.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.user_id, u.name, c.category_id, c.category
from categories c
cross join users u
order by u.user_id, c.category_id;`,
      changesResult: false,
      why: 'Both give the same 6 rows: a cross join is every pair, and which table is named first does not change the set of pairs. The SELECT list and ORDER BY fix the columns and order.',
      conclusion: 'The order of tables in a cross join does not change its result; only the SELECT list and ORDER BY shape it.',
    },
    {
      name: 'Add one category',
      hypothesis: 'One more category adds one row for every shopper.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into categories (category_id, category) values (3, 'Beads')"],
      changesResult: true,
      why: '3 shoppers × 3 categories = 9 rows: each shopper gains a Beads pair.',
      conclusion: 'A new row on one side multiplies through the whole other side — predict the size before cross joining big tables.',
    },
  ],
  teaching: {
    scenario: 'A craft-supplies marketplace wants to seed a “notify me about this category” table with one row for every shopper and every category, so each can later be switched on or off.',
    statement: 'Return every combination of shopper and category as user_id, name, category_id and category. The rows may be in any order.',
    objective: 'Use CROSS JOIN to produce every pair from two tables, and predict its size as the product of the two table sizes.',
    assumptions: ['No combination is excluded.', 'user_id and category_id are unrelated numbers.'],
    intuition: 'Write every category next to every shopper — a multiplication table of the two lists.',
    construction: [
      'Predict the row count: number of users × number of categories.',
      'Write `from users u cross join categories c`.',
      'Select u.user_id, u.name, c.category_id, c.category.',
      'Optionally sort by user, then category, so the list is easy to read.',
    ],
    processing: 'Logically: FROM users → CROSS JOIN categories (every pair) → SELECT the four columns → ORDER BY user_id, category_id.',
    complexity: 'Exactly u × c rows: fine for small lists, enormous for two big tables (10,000 users × 1,000 categories is ten million rows).',
    mistakes: ['Adding ON to a CROSS JOIN.', 'Using an alias that FROM never declared.', 'Joining on unrelated ids.', 'Using LEFT JOIN, which keeps users when there are no categories.'],
    hints: ['How many rows should 3 shoppers and 2 categories give?', 'Which join has no condition at all?', 'What should happen when one table is empty?'],
    edgeCases: ['Either table empty: no rows.', 'One row on each side: one pair.', 'Duplicate names: still one row per user per category, because rows are paired, not names.'],
    postgresNotes: [
      'Odyssey uses snake_case names for the source’s Users and Categories tables and their columns (users, user_id, name, categories, category_id, category), because PostgreSQL folds unquoted names to lower case.',
      'In PostgreSQL, CROSS JOIN never accepts ON. MySQL treats JOIN, INNER JOIN and CROSS JOIN as interchangeable, so `cross join … on …` is accepted there but is a syntax error here.',
    ],
    practice: 'Given a subscriptions(user_id, category_id) table, return every shopper–category pair the shopper has NOT yet subscribed to.',
  },
};
