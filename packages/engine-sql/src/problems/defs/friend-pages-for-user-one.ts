import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct l.page_id as recommended_page
from friendship f
join likes l on (f.user1_id = 1 and l.user_id = f.user2_id)
             or (f.user2_id = 1 and l.user_id = f.user1_id)
where not exists (select 1 from likes mine
                  where mine.user_id = 1 and mine.page_id = l.page_id)
order by recommended_page;`;

export const friendPagesForUserOne: SqlProblemDef = {
  id: 'friend-pages-for-user-one',
  title: 'Pages to recommend to user 1 from their friends’ likes',
  catalogueIds: ['lc1264'],
  interpreted: false,
  area: 9,
  concepts: ['a friendship stored in either column', 'anti-join with NOT EXISTS', 'DISTINCT removes repeated recommendations', 'UNION as the two-direction alternative'],
  tables: [
    {
      name: 'friendship',
      meaning: 'Friend links on a neighbourhood events app. Each friendship is stored once, in either direction.',
      columns: [
        { name: 'user1_id', type: 'integer', primaryKey: true, meaning: 'One member of the friendship.' },
        { name: 'user2_id', type: 'integer', primaryKey: true, meaning: 'The other member of the friendship.' },
      ],
    },
    {
      name: 'likes',
      meaning: 'Which members have liked which event pages.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The member who liked the page.' },
        { name: 'page_id', type: 'integer', primaryKey: true, meaning: 'The event page they liked.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1’s friends are 2, 3 and 4 (4 is stored in the first column). They like 23, 24, 56, 77 and 88; 77 is liked twice and 88 is already liked by user 1. Pages liked only by users 5 and 6 are not from friends.',
      rows: {
        friendship: [
          [1, 2],
          [1, 3],
          [4, 1],
          [2, 3],
          [5, 6],
        ],
        likes: [
          [1, 88],
          [2, 23],
          [2, 77],
          [3, 24],
          [3, 77],
          [4, 56],
          [4, 88],
          [5, 11],
          [6, 33],
        ],
      },
    },
    {
      id: 'friends-listed-first',
      name: 'User 1 only in the second column',
      why: 'Both of user 1’s friendships are stored with user 1 second, both friends like page 40, and page 41 is already liked by user 1, so only 40 is recommended, once.',
      rows: {
        friendship: [
          [7, 1],
          [9, 1],
          [7, 9],
        ],
        likes: [
          [7, 40],
          [9, 40],
          [9, 41],
          [1, 41],
          [1, 42],
          [8, 43],
        ],
      },
    },
    {
      id: 'nothing-new',
      name: 'Nothing new to suggest',
      why: 'User 1’s only friend likes only page 60, which user 1 already likes, so there is nothing to recommend and the answer is empty.',
      rows: {
        friendship: [[1, 2]],
        likes: [
          [1, 60],
          [2, 60],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['recommended_page'],
      rows: [[23], [24], [56], [77]],
    },
    'friends-listed-first': {
      columns: ['recommended_page'],
      rows: [[40]],
    },
    'nothing-new': {
      columns: ['recommended_page'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each recommended page number once, under the name recommended_page.',
      why: 'Two friends can like the same page, and it should be suggested only once.',
      how: 'Page 77 is liked by friends 2 and 3 and arrives twice; DISTINCT keeps one 77.',
      alternatives: 'GROUP BY l.page_id removes the duplicates in the same way.',
      tradeoff: 'DISTINCT states the intent directly when nothing is being aggregated.',
      when: 'Lists of things reachable through several paths.',
    },
    {
      line: 2,
      what: 'Reads the friendship links, calling the table f.',
      why: 'User 1’s friends are found through these links.',
      how: 'Five links in the sample, three of which involve user 1.',
      alternatives: 'A list of user 1’s friends could be built first with UNION and then joined.',
      tradeoff: 'Reading the links directly keeps it one SELECT the trace can draw.',
      when: 'Starting from a relationship table to reach related rows.',
    },
    {
      line: 3,
      what: 'Joins a like when user 1 is the first member and the liker is the second.',
      why: 'A friendship stored as (1, x) makes x a friend of user 1.',
      how: 'Link (1, 2) attaches user 2’s likes of 23 and 77; link (1, 3) attaches 24 and 77.',
      alternatives: 'A CASE in the join could pick the other member in one comparison.',
      tradeoff: 'Two explicit branches are longer but easy to check one direction at a time.',
      when: 'Symmetric relationships stored only once.',
    },
    {
      line: 4,
      what: 'Also joins a like when user 1 is the second member and the liker is the first.',
      why: 'A friendship stored as (x, 1) also makes x a friend of user 1.',
      how: 'Link (4, 1) attaches user 4’s likes of 56 and 88.',
      alternatives: 'Leaving this branch out would lose every friend stored in the first column.',
      tradeoff: 'An OR join is harder to index than two separate queries joined by UNION.',
      when: 'Whenever a pair can be stored in either order.',
    },
    {
      line: 5,
      what: 'Keeps a page only when user 1 has no like row for it.',
      why: 'Recommending a page user 1 already likes would be pointless.',
      how: 'Page 88 is liked by friend 4 but also by user 1, so it is removed.',
      alternatives: 'l.page_id not in (select page_id from likes where user_id = 1) works because page_id is never NULL.',
      tradeoff: 'NOT EXISTS is safe even if NULLs appear; NOT IN breaks on a single NULL.',
      when: 'Excluding things a person already has.',
    },
    {
      line: 6,
      what: 'Ties the subquery to user 1 and to the page being considered.',
      why: 'The anti-join must look for this exact page among user 1’s likes.',
      how: 'For page 23 the subquery finds no row (1, 23), so 23 is kept.',
      alternatives: 'A LEFT JOIN to user 1’s likes with an IS NULL test is the join form of the same idea.',
      tradeoff: 'The correlated subquery reads as a plain sentence about the page.',
      when: 'Correlated anti-joins on a composite key.',
    },
    {
      line: 7,
      what: 'Sorts the recommendations by page number and ends the statement.',
      why: 'Any order is accepted; a sorted list is easy to compare with the expected one.',
      how: 'The sample prints 23, 24, 56 and 77.',
      alternatives: 'With DISTINCT, ORDER BY may only use expressions that are in the SELECT list.',
      tradeoff: 'Sorting costs a little and helps people reading the result.',
      when: 'Presenting a small list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Friends first with UNION, then IN and NOT IN',
      sql: `select distinct page_id as recommended_page
from likes
where user_id in (select user2_id from friendship where user1_id = 1
                  union
                  select user1_id from friendship where user2_id = 1)
  and page_id not in (select page_id from likes where user_id = 1)
order by recommended_page;`,
      verdict: 'equivalent',
      explanation: 'The UNION builds user 1’s friend list from both directions, then the outer query keeps their pages that user 1 has not liked.',
      readability: 'Reads in two clear steps: who are the friends, what do they like.',
      performance: 'Each direction can use an index on its own column; NOT IN is safe here only because page_id is never NULL.',
      prefer: 'This when the friend list is reused; the join when one drawable SELECT is wanted.',
    },
    {
      name: 'Only one direction of friendship',
      sql: `select distinct l.page_id as recommended_page
from friendship f
join likes l on l.user_id = f.user2_id
where f.user1_id = 1
  and not exists (select 1 from likes mine where mine.user_id = 1 and mine.page_id = l.page_id)
order by recommended_page;`,
      verdict: 'differs',
      differsOn: ['sample', 'friends-listed-first'],
      explanation: 'Friends stored in the first column, such as 4 in the sample and 7 and 9 in the edge case, are never found.',
      readability: 'Simpler, but it treats the links as one-way.',
      performance: 'Cheaper, and wrong.',
      prefer: 'The reference: friendship works in both directions.',
    },
  ],
  debugging: [
    {
      name: 'No DISTINCT',
      sql: `select l.page_id as recommended_page
from friendship f
join likes l on (f.user1_id = 1 and l.user_id = f.user2_id)
             or (f.user2_id = 1 and l.user_id = f.user1_id)
where not exists (select 1 from likes mine
                  where mine.user_id = 1 and mine.page_id = l.page_id)
order by recommended_page;`,
      errorPattern: null,
      differsOn: ['sample', 'friends-listed-first'],
      what: 'No error, but a page liked by two friends is recommended twice.',
      where: 'The SELECT list has no DISTINCT.',
      why: 'The join produces one row per friend who liked the page.',
      diagnose: 'Page 77 appears twice in the sample result.',
      fix: 'Add DISTINCT, or GROUP BY the page.',
      prevent: 'Ask whether a value can reach the result by more than one path.',
    },
    {
      name: 'ORDER BY a column outside a DISTINCT list',
      sql: `select distinct l.page_id as recommended_page
from friendship f
join likes l on (f.user1_id = 1 and l.user_id = f.user2_id)
             or (f.user2_id = 1 and l.user_id = f.user1_id)
order by l.user_id;`,
      errorPattern: 'for SELECT DISTINCT, ORDER BY expressions must appear in select list',
      what: 'PostgreSQL refuses the statement.',
      where: '`order by l.user_id` with `select distinct l.page_id`.',
      why: 'After DISTINCT a page may stand for several users, so there is no single user_id to sort it by.',
      diagnose: 'The error says ORDER BY expressions must appear in the select list.',
      fix: 'Order by recommended_page, or select the column you want to sort by.',
      prevent: 'With DISTINCT, sort only by what you select.',
    },
  ],
  experiments: [
    {
      name: 'User 1 likes page 23 too',
      hypothesis: 'Once user 1 likes page 23, it is no longer recommended.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into likes (user_id, page_id) values (1, 23)'],
      why: 'The NOT EXISTS subquery now finds the row (1, 23).',
      conclusion: 'The anti-join removes exactly the pages user 1 already has.',
      changesResult: true,
    },
    {
      name: 'NOT IN instead of NOT EXISTS',
      hypothesis: 'With no NULL page_id values, NOT IN gives the same recommendations.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct l.page_id as recommended_page
from friendship f
join likes l on (f.user1_id = 1 and l.user_id = f.user2_id)
             or (f.user2_id = 1 and l.user_id = f.user1_id)
where l.page_id not in (select page_id from likes where user_id = 1)
order by recommended_page;`,
      why: 'page_id is part of the key, so it is never NULL and NOT IN cannot turn unknown.',
      conclusion: 'The two forms agree on clean data; NOT EXISTS stays correct if NULLs ever appear.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood events app wants to suggest event pages to a member based on what their friends like, starting with member 1.',
    statement: 'Friendships are stored once in either column. Return recommended_page: every page liked by at least one friend of user 1 that user 1 has not liked, each page once. Any order is accepted.',
    objective: 'Follow a symmetric relationship in both directions and remove already-owned items with an anti-join.',
    assumptions: ['A friendship pair is stored only once.', 'Nobody is their own friend.', 'page_id is never NULL.'],
    intuition: 'First find user 1’s friends by looking in both columns, then collect what they like, then throw away what user 1 already likes and repeats.',
    construction: ['Read friendship links.', 'Join likes where the other member of a link involving user 1 is the liker.', 'Drop pages user 1 already likes with NOT EXISTS.', 'Remove repeats with DISTINCT.'],
    processing: 'FROM friendship → JOIN likes (either direction) → WHERE NOT EXISTS (user 1’s like) → SELECT DISTINCT page → ORDER BY.',
    complexity: 'The join is about the friend links of user 1 times their likes; the anti-join is one key lookup per candidate page.',
    mistakes: ['Looking for user 1 only in user1_id.', 'Forgetting DISTINCT, so popular pages repeat.', 'Using NOT IN on a column that may contain NULL.'],
    hints: ['If the link is (4, 1), who is the friend?', 'How many rows does page 77 produce before DISTINCT?', 'How do you keep rows that have NO match in another table?'],
    edgeCases: ['User 1 stored in the second column.', 'Two friends liking the same page.', 'A friend’s page that user 1 already likes.', 'Nothing new to suggest: empty.'],
    postgresNotes: ['PostgreSQL rejects ORDER BY on a column outside a SELECT DISTINCT list; MySQL may accept it and pick a value.', 'NOT IN returns no rows if the subquery contains a NULL, in both databases; NOT EXISTS does not have that trap.'],
    practice: 'Rank the recommendations by how many of user 1’s friends like each page, most popular first.',
  },
};
