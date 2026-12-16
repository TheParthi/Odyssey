import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct l.page_id as recommended_page
from friendship f
join likes l on l.user_id = case when f.user1_id = 1 then f.user2_id else f.user1_id end
left join likes mine on mine.user_id = 1 and mine.page_id = l.page_id
where (f.user1_id = 1 or f.user2_id = 1)
  and mine.page_id is null
order by recommended_page;`;

export const suggestedPages: SqlProblemDef = {
  id: 'suggested-pages',
  title: 'Pages to suggest to user 1',
  catalogueIds: ['tuf30'],
  interpreted: true,
  area: 12,
  concepts: ['friendship stored in either direction', 'CASE in a join condition', 'anti-join to remove what the user already likes', 'DISTINCT across several friends'],
  tables: [
    {
      name: 'friendship',
      meaning: 'One row per friendship between two users. A friendship is stored once, with either user in either column.',
      columns: [
        { name: 'user1_id', type: 'integer', meaning: 'One of the friends.' },
        { name: 'user2_id', type: 'integer', meaning: 'The other.' },
      ],
    },
    {
      name: 'likes',
      meaning: 'One row per page a user likes.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The user.' },
        { name: 'page_id', type: 'integer', meaning: 'A page they like.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1’s friends appear in both columns; pages liked by several friends must be listed once, and page 88 must go because user 1 already likes it.',
      rows: {
        friendship: [
          [1, 2],
          [1, 3],
          [1, 4],
          [2, 3],
          [2, 4],
          [2, 5],
          [6, 1],
        ],
        likes: [
          [1, 88],
          [2, 23],
          [3, 24],
          [4, 56],
          [5, 11],
          [6, 33],
          [2, 77],
          [3, 77],
          [6, 88],
          [3, 88],
        ],
      },
    },
    {
      id: 'friend-of-friend',
      name: 'Friends of friends do not count',
      why: 'User 5 is a friend of user 2 but not of user 1, so page 11 that only user 5 likes must not be suggested.',
      rows: {
        friendship: [
          [2, 1],
          [2, 5],
        ],
        likes: [
          [2, 40],
          [5, 11],
        ],
      },
    },
    {
      id: 'all-known',
      name: 'Nothing new',
      why: 'User 1 already likes every page their friends like, so there is nothing to suggest: an empty result.',
      rows: {
        friendship: [[1, 2]],
        likes: [
          [1, 7],
          [2, 7],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['recommended_page'],
      rows: [[23], [24], [33], [56], [77]],
    },
    'friend-of-friend': {
      columns: ['recommended_page'],
      rows: [[40]],
    },
    'all-known': {
      columns: ['recommended_page'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each suggested page once.',
      why: 'Two friends liking the same page should not suggest it twice.',
      how: 'DISTINCT removes repeated result rows after everything else: page 77, liked by friends 2 and 3, appears once.',
      alternatives: '`group by l.page_id` removes duplicates the same way.',
      tradeoff: 'DISTINCT says “no repeats”; GROUP BY is for when you also count or sum.',
      when: 'Lists built from several paths that can reach the same value.',
    },
    {
      line: 2,
      what: 'Reads the friendships, in either direction.',
      why: 'Suggestions come from user 1’s friends.',
      how: 'Every friendship row is read; WHERE below keeps only those that involve user 1.',
      alternatives: 'A view that stores each friendship in both directions would simplify the join.',
      tradeoff: 'Here the data is stored once, so the query handles both directions.',
      when: 'Symmetric relationships stored once.',
    },
    {
      line: 3,
      what: 'Attaches the pages liked by the OTHER person in each friendship.',
      why: 'In a friendship involving user 1, the friend is whichever column is not user 1.',
      how: 'CASE picks user2_id when user1_id is 1, and user1_id otherwise. For (6, 1) the friend is 6, who likes 33 and 88.',
      alternatives: 'Two joins, one per direction, combined with UNION.',
      tradeoff: 'CASE handles both directions in one join; UNION is easier to read for beginners but repeats the query.',
      when: 'Picking “the other side” of a pair.',
    },
    {
      line: 4,
      what: 'Looks for the same page among user 1’s own likes.',
      why: 'Pages user 1 already likes must not be suggested.',
      how: 'A LEFT JOIN: if user 1 likes the page, mine is filled in; if not, mine is NULL. Page 88 finds user 1’s like.',
      alternatives: '`except` would remove user 1’s pages from the friends’ pages in a second query.',
      tradeoff: 'The anti-join does it in one block.',
      when: 'Removing what someone already has.',
    },
    {
      line: 5,
      what: 'Keeps only friendships that involve user 1.',
      why: 'Friends of other users are not user 1’s friends.',
      how: 'The brackets matter: the OR must be decided before the AND on the next line.',
      alternatives: '`1 in (f.user1_id, f.user2_id)` is the same test.',
      tradeoff: 'IN is shorter; the bracketed OR shows the two directions.',
      when: 'Filtering a symmetric relation for one member.',
    },
    {
      line: 6,
      what: 'Keeps only pages user 1 does not already like.',
      why: 'That is the anti-join’s test.',
      how: 'mine.page_id is NULL exactly when the LEFT JOIN found nothing. Page 88 is removed here.',
      alternatives: '`mine.user_id is null` is the same test.',
      tradeoff: 'Test a column that is never NULL in a real row.',
      when: 'Every anti-join: LEFT JOIN, then IS NULL on the key.',
    },
    {
      line: 7,
      what: 'Sorts the pages and ends the statement.',
      why: 'A stable order makes the result easy to check.',
      how: 'ORDER BY uses the output alias.',
      alternatives: 'Sort by how many friends like each page — that needs GROUP BY and COUNT.',
      tradeoff: 'Id order is simple; popularity order is more useful.',
      when: 'Any result that is a list of ids.',
    },
  ],
  alternatives: [
    {
      name: 'Without DISTINCT',
      sql: `select l.page_id as recommended_page
from friendship f
join likes l on l.user_id = case when f.user1_id = 1 then f.user2_id else f.user1_id end
left join likes mine on mine.user_id = 1 and mine.page_id = l.page_id
where (f.user1_id = 1 or f.user2_id = 1)
  and mine.page_id is null
order by recommended_page;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Page 77 is liked by two friends and comes back twice.',
      readability: 'One word shorter.',
      performance: 'Skips the de-duplication.',
      prefer: 'The reference.',
    },
    {
      name: 'IN instead of the bracketed OR',
      sql: `select distinct l.page_id as recommended_page
from friendship f
join likes l on l.user_id = case when f.user1_id = 1 then f.user2_id else f.user1_id end
left join likes mine on mine.user_id = 1 and mine.page_id = l.page_id
where 1 in (f.user1_id, f.user2_id)
  and mine.page_id is null
order by recommended_page;`,
      verdict: 'equivalent',
      explanation: '`1 in (a, b)` means `a = 1 or b = 1`, with no bracket to forget.',
      readability: 'Shorter and safer.',
      performance: 'Same.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'OR without brackets',
      sql: `select distinct l.page_id as recommended_page
from friendship f
join likes l on l.user_id = case when f.user1_id = 1 then f.user2_id else f.user1_id end
left join likes mine on mine.user_id = 1 and mine.page_id = l.page_id
where f.user1_id = 1 or f.user2_id = 1
  and mine.page_id is null
order by recommended_page;`,
      errorPattern: null,
      differsOn: ['sample', 'all-known'],
      what: 'No error; pages user 1 already likes come back.',
      where: 'WHERE — the missing brackets.',
      why: 'AND binds tighter than OR, so this reads `user1_id = 1 OR (user2_id = 1 AND not liked)`: friendships stored as (1, x) skip the “already liked” test.',
      diagnose: 'A page user 1 likes appears in the suggestions.',
      fix: 'Bracket the OR.',
      prevent: 'Always bracket an OR that sits next to an AND.',
    },
    {
      name: 'Ambiguous column',
      sql: `select distinct page_id
from friendship f
join likes l on l.user_id = f.user2_id
left join likes mine on mine.user_id = 1 and mine.page_id = l.page_id;`,
      errorPattern: 'column reference "page_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `page_id`.',
      why: 'Both copies of likes (l and mine) have page_id.',
      diagnose: 'Qualify the column the message names.',
      fix: '`l.page_id`.',
      prevent: 'Qualify columns whenever a table is read twice.',
    },
  ],
  experiments: [
    {
      name: 'Every friend’s like',
      hypothesis: 'Before the anti-join and DISTINCT, each friend’s likes appear, including two copies each of pages 88 and 77.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select case when f.user1_id = 1 then f.user2_id else f.user1_id end as friend, l.page_id
from friendship f
join likes l on l.user_id = case when f.user1_id = 1 then f.user2_id else f.user1_id end
where f.user1_id = 1 or f.user2_id = 1
order by friend, l.page_id;`,
      why: 'Friends 2, 3, 4 and 6 with their pages; 77 twice and 88 twice.',
      conclusion: 'The anti-join removes both 88s and DISTINCT merges the two 77s.',
      changesResult: true,
    },
    {
      name: 'User 1 likes page 23',
      hypothesis: 'Once user 1 likes page 23, it is no longer suggested.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into likes (user_id, page_id) values (1, 23)'],
      why: 'The anti-join now finds user 1’s like of 23.',
      conclusion: 'Suggestions follow what the user already likes.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A social network suggests pages to user 1: pages their friends like that user 1 does not like yet.',
    statement: 'Return, without duplicates, every page liked by at least one friend of user 1 and not liked by user 1, as recommended_page, sorted.',
    objective: 'Follow a relationship stored in either direction, remove what the user already has with an anti-join, and de-duplicate with DISTINCT.',
    assumptions: ['A friendship is stored once, in either order.', 'A user likes a page at most once.'],
    intuition: 'Find user 1’s friends, collect what they like, take away what user 1 likes, and list each page once.',
    construction: ['Keep friendships involving user 1.', 'Pick the other person with CASE and join their likes.', 'LEFT JOIN user 1’s likes and keep where none.', 'DISTINCT and sort.'],
    processing: 'Logically: FROM friendship → JOIN the friend’s likes → LEFT JOIN user 1’s likes → WHERE involves user 1 AND not already liked → SELECT DISTINCT page → ORDER BY.',
    complexity: 'Each friendship meets the friend’s likes, then one lookup in user 1’s likes: roughly O(f·k) for f friendships and k likes per user.',
    mistakes: ['Only reading user1_id = 1.', 'Forgetting the brackets around OR.', 'Leaving out DISTINCT.'],
    hints: ['In (6, 1), who is user 1’s friend?', 'How do you remove pages user 1 already likes?', 'Why might a page appear twice?'],
    edgeCases: ['Friendships stored in both orders.', 'Friends of friends.', 'Nothing new: empty result.'],
    practice: 'Also return how many friends like each suggested page, and sort by it.',
  },
};
