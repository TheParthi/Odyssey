import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id, count(follower_id) as followers_count
from followers
group by user_id
order by user_id;`;

export const followerCount: SqlProblemDef = {
  id: 'follower-count',
  title: 'Follower count of each user',
  catalogueIds: ['tuf54', 'lc1729'],
  interpreted: true,
  area: 9,
  concepts: ['COUNT per group', 'GROUP BY', 'one row per pair', 'what a row stands for'],
  tables: [
    {
      name: 'followers',
      meaning: 'One row per follow on a social app: follower_id follows user_id. A pair appears at most once.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The user being followed.' },
        { name: 'follower_id', type: 'integer', meaning: 'The user who follows them.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 has one follower, user 2 has two and user 0 has one; follows go both ways independently.',
      rows: {
        followers: [
          [0, 1],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
    },
    {
      id: 'one-star',
      name: 'One popular user',
      why: 'Everyone follows user 9, and user 9 follows nobody: one group with four followers.',
      rows: {
        followers: [
          [9, 1],
          [9, 2],
          [9, 3],
          [9, 4],
        ],
      },
    },
    {
      id: 'nobody',
      name: 'No follows',
      why: 'No follow exists, so no user appears in the table and the answer is empty.',
      rows: { followers: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'followers_count'],
      rows: [[0, 1], [1, 1], [2, 2]],
    },
    'one-star': {
      columns: ['user_id', 'followers_count'],
      rows: [[9, 4]],
    },
    nobody: {
      columns: ['user_id', 'followers_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each followed user and how many followers they have.',
      why: 'The question asks for a follower count per user.',
      how: 'count(follower_id) counts the group’s rows whose follower_id is not NULL — here every row, since each row is one follow.',
      alternatives: '`count(*)` gives the same, because follower_id is never NULL; `count(distinct follower_id)` would guard against duplicate follows.',
      tradeoff: 'Counting the column says what is being counted; DISTINCT costs a de-duplication and is only needed if duplicates can exist.',
      when: 'Counting the members of each group.',
    },
    {
      line: 2,
      what: 'Reads every follow relationship.',
      why: 'Each row is one follower of one user.',
      how: 'A user with no followers never appears as user_id, so they cannot appear in the result either.',
      alternatives: 'Starting from a users table with a LEFT JOIN would list users with 0 followers too.',
      tradeoff: 'This table only knows users who are followed; that matches the question.',
      when: 'Counting relationships stored one per row.',
    },
    {
      line: 3,
      what: 'Makes one group per followed user.',
      why: 'The question wants one count for each user.',
      how: 'The sample becomes three groups: user 0 (1 row), user 1 (1 row) and user 2 (2 rows).',
      alternatives: '`group by follower_id` would count how many people each user FOLLOWS — the other direction.',
      tradeoff: 'The grouping column decides which question is answered.',
      when: 'Counting rows per entity, one result row each.',
    },
    {
      line: 4,
      what: 'Sorts by user id and ends the statement.',
      why: 'Makes the result easy to check.',
      how: 'Applied to the grouped rows.',
      alternatives: '`order by followers_count desc` ranks the most followed first.',
      tradeoff: 'Lookup order versus ranking.',
      when: 'Every result a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT(*)',
      sql: `select user_id, count(*) as followers_count
from followers
group by user_id
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'Counts rows instead of non-NULL follower ids; with no NULLs they agree on every dataset.',
      readability: 'Shortest.',
      performance: 'Same.',
      prefer: 'Either; count the column when NULLs are possible and should not count.',
    },
    {
      name: 'Grouped by the follower',
      sql: `select follower_id as user_id, count(*) as followers_count
from followers
group by follower_id
order by follower_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-star'],
      explanation: 'Counts how many users each person follows — the opposite direction of the relationship.',
      readability: 'Same shape, other question.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'COUNT with no group',
      sql: `select user_id, count(follower_id) as followers_count
from followers;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `user_id` next to an aggregate.',
      why: 'Without GROUP BY, count(…) is over the whole table, and user_id has many values for that single row.',
      diagnose: 'The message names user_id: add the grouping the question implies.',
      fix: 'Add `group by user_id`.',
      prevent: '“Per user” means GROUP BY user_id.',
    },
    {
      name: 'Counting distinct users instead',
      sql: `select user_id, count(distinct user_id) as followers_count
from followers
group by user_id
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-star'],
      what: 'No error; every user shows 1.',
      where: '`count(distinct user_id)`.',
      why: 'Inside a user’s group there is only one user_id, so its distinct count is always 1.',
      diagnose: 'A column that is the group key always has one distinct value per group.',
      fix: 'Count follower_id.',
      prevent: 'Count the thing that varies within the group.',
    },
  ],
  experiments: [
    {
      name: 'Who follows whom',
      hypothesis: 'Grouping by follower_id instead of user_id answers “how many does each person follow?”.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select follower_id, count(user_id) as following_count
from followers
group by follower_id
order by follower_id;`,
      why: 'User 0 follows two users, user 1 follows two; the counts and the ids change.',
      conclusion: 'The grouping column chooses the direction of the relationship.',
      changesResult: true,
    },
    {
      name: 'A new follower for user 1',
      hypothesis: 'One new follow row raises exactly one user’s count by one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into followers (user_id, follower_id) values (1, 2)'],
      why: 'User 1 now has two followers.',
      conclusion: 'The count is the number of rows in the group.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A social app shows each user how many followers they have.',
    statement: 'For every user who has at least one follower, return the user id and the number of followers, sorted by user id.',
    objective: 'Count the rows of each group, and choose the grouping column that matches the question’s direction.',
    assumptions: ['A follow is stored once.', 'No column is NULL.'],
    intuition: 'Each row is one follower; put each user’s rows together and count them.',
    construction: ['Decide which column is “the user being followed”.', 'Group by it.', 'Count the followers.', 'Sort by user id.'],
    processing: 'Logically: FROM followers → GROUP BY user_id → SELECT user_id, COUNT(follower_id) → ORDER BY user_id.',
    complexity: 'One grouping pass, sorting or hashing the rows by the group key: about O(n log n).',
    mistakes: ['Grouping by the wrong side of the relationship.', 'Leaving out GROUP BY.', 'Counting the group key.'],
    hints: ['In row (2, 0), who follows whom?', 'Which column should form the groups?', 'What does each row of a group stand for?'],
    edgeCases: ['Mutual follows count once on each side.', 'One user with every follower.', 'No follows: empty result.'],
    practice: 'Find every pair of users who follow each other, listing each pair once.',
  },
};
