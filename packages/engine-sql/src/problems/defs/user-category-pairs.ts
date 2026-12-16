import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.name as user_name, c.name as category
from users u
cross join categories c
order by u.name, c.name;`;

export const userCategoryPairs: SqlProblemDef = {
  id: 'user-category-pairs',
  title: 'Every user paired with every category',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf91',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 91 before that page was opened; the page turned out to pose a different task, so row 91 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 11,
  concepts: ['CROSS JOIN', 'Cartesian product', 'row count = product of sizes', 'an empty side empties the result'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per subscriber of a newsletter service.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Subscriber number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'categories',
      meaning: 'One row per newsletter topic.',
      columns: [{ name: 'name', type: 'text', primaryKey: true, meaning: 'Topic name.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two users and three topics: the result must have exactly 2 × 3 = 6 rows, one per possible preference.',
      rows: {
        users: [
          [1, 'Ira'],
          [2, 'Jo'],
        ],
        categories: [['Books'], ['Music'], ['Toys']],
      },
    },
    {
      id: 'one-each',
      name: 'One user, one topic',
      why: '1 × 1 = 1: the smallest non-empty product, a single pair.',
      rows: {
        users: [[1, 'Ira']],
        categories: [['Books']],
      },
    },
    {
      id: 'no-categories',
      name: 'No topics yet',
      why: 'Anything times zero is zero: with no topics there are no pairs, even though there is a user.',
      rows: {
        users: [[1, 'Ira']],
        categories: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_name', 'category'],
      rows: [
        ['Ira', 'Books'],
        ['Ira', 'Music'],
        ['Ira', 'Toys'],
        ['Jo', 'Books'],
        ['Jo', 'Music'],
        ['Jo', 'Toys'],
      ],
    },
    'one-each': { columns: ['user_name', 'category'], rows: [['Ira', 'Books']] },
    'no-categories': { columns: ['user_name', 'category'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns one user name and one category name per row.',
      why: 'Each row is one possible preference a user could switch on.',
      how: 'Both tables have a `name` column, so each is qualified and given its own alias in the output.',
      alternatives: 'Return `u.id` instead of the name if the pairs feed another table.',
      tradeoff: 'Names are for people; ids are for storing pairs, because names can change or repeat.',
      when: 'Lists of combinations shown to a person.',
    },
    {
      line: 2,
      what: 'Reads every user, calling the table `u`.',
      why: 'Every user gets a row for every category.',
      how: 'Two users in the sample, Ira and Jo.',
      alternatives: 'Starting from categories gives the same pairs; only the column order would differ.',
      tradeoff: 'For a cross join the order of the tables does not change which pairs exist.',
      when: 'Building a grid of all combinations.',
    },
    {
      line: 3,
      what: 'Pairs every user with every category.',
      why: 'The question asks for all possible pairs, whether or not anybody chose them.',
      how: 'CROSS JOIN has no condition: each of the 2 users meets each of the 3 categories, giving 6 rows. If either table is empty, the result is empty.',
      alternatives: '`from users u, categories c` (the comma form) or `join categories c on true` give the same rows.',
      tradeoff: 'CROSS JOIN says on purpose that there is no condition; a comma join looks like a join whose condition was forgotten.',
      when: 'Calendars, grids, default settings for every user — any “every A with every B”.',
    },
    {
      line: 4,
      what: 'Sorts by user, then category, and ends the statement.',
      why: 'One user’s pairs together, topics alphabetical within each user.',
      how: 'Sorts on the first key, using the second only within equal first keys.',
      alternatives: '`order by c.name, u.name` groups the list by topic instead.',
      tradeoff: 'Either is complete; pick the grouping the reader needs.',
      when: 'Any two-key list printed as rows.',
    },
  ],
  alternatives: [
    {
      name: 'Comma join',
      sql: `select u.name as user_name, c.name as category
from users u, categories c
order by u.name, c.name;`,
      verdict: 'equivalent',
      explanation: 'Listing two tables with a comma and no WHERE is a cross join.',
      readability: 'Shorter, but a reader cannot tell a deliberate product from a missing condition. The logical trace refuses comma joins for that reason.',
      performance: 'Identical.',
      prefer: 'The reference.',
    },
    {
      name: 'Inner join on the names',
      sql: `select u.name as user_name, c.name as category
from users u
join categories c on c.name = u.name
order by u.name, c.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-each'],
      explanation: 'Adds a condition that no pair meets — a person’s name is never a topic — so the result is empty.',
      readability: 'Looks like a join, answers nothing.',
      performance: 'Irrelevant.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'ON after CROSS JOIN',
      sql: `select u.name, c.name
from users u
cross join categories c on true;`,
      errorPattern: 'syntax error at or near "on"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At `on`.',
      why: 'CROSS JOIN takes no condition, so ON is not allowed after it.',
      diagnose: 'A syntax error at ON right after a join keyword: check whether that join type accepts a condition.',
      fix: 'Drop `on true`, or write `join categories c on true`.',
      prevent: 'CROSS JOIN: no ON. Every other join: ON (or USING).',
    },
    {
      name: 'LEFT JOIN on false',
      sql: `select u.name as user_name, c.name as category
from users u
left join categories c on false
order by u.name, c.name;`,
      errorPattern: null,
      differsOn: ['sample', 'one-each', 'no-categories'],
      what: 'No error; one row per user with a NULL category.',
      where: '`left join … on false`.',
      why: 'No pair satisfies `false`, so every user is unmatched and padded with NULL. A product needs a condition that is always TRUE, or none.',
      diagnose: 'Count the rows: users × categories expected, users only received.',
      fix: 'Use `cross join categories c`.',
      prevent: 'Predict the row count before running a join.',
    },
  ],
  experiments: [
    {
      name: 'Count the pairs two ways',
      hypothesis: 'The number of pairs is the number of users times the number of categories.',
      caseId: 'sample',
      before: `select count(*) as pairs
from users u
cross join categories c;`,
      after: `select (select count(*) from users) * (select count(*) from categories) as pairs;`,
      why: 'Both give 6: a cross join’s size is the product of the two sizes.',
      conclusion: 'You can predict a cross join’s size before running it — and should, on large tables.',
      changesResult: false,
    },
    {
      name: 'Add a topic',
      hypothesis: 'One more category adds one row per user.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into categories (name) values (\'Games\')'],
      why: '2 users × 4 categories = 8 rows.',
      conclusion: 'Each new row on one side multiplies through the other side.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A newsletter service is building a preferences page that lists every topic for every subscriber, ready to be switched on or off.',
    statement: 'Return every combination of user name and category name, ordered by user name and then category name.',
    objective: 'Use CROSS JOIN to build every combination and predict its size.',
    assumptions: ['User names may repeat; categories are unique.', 'No combination is excluded.'],
    intuition: 'Write every topic next to every person: that is a multiplication table of the two lists.',
    construction: ['Predict the row count: users × categories.', 'CROSS JOIN the two tables.', 'Qualify the two name columns.', 'Sort by user, then category.'],
    processing: 'Logically: FROM users → CROSS JOIN categories (every pair) → SELECT the two names → ORDER BY user, category.',
    complexity: 'Exactly u × c rows: fine for small lists, enormous for two big tables.',
    mistakes: ['Adding ON to a CROSS JOIN.', 'Leaving the names unqualified.', 'Not predicting the size.'],
    hints: ['How many rows should 2 users and 3 topics give?', 'Which join has no condition?', 'Which `name` is which?'],
    edgeCases: ['An empty table on either side: empty result.', 'One of each: one row.', 'Repeated user names: still one row per user per topic.'],
    practice: 'Pair every user with every category they have NOT yet subscribed to, given a subscriptions table.',
  },
};
