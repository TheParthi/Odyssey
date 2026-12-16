import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with friends as (
  select user1_id as user_id, user2_id as friend_id from friendship
  union
  select user2_id, user1_id from friendship
)
select fr.user_id, l.page_id, count(*) as friends_likes
from friends fr
join likes l on l.user_id = fr.friend_id
left join likes own on own.user_id = fr.user_id and own.page_id = l.page_id
where own.user_id is null
group by fr.user_id, l.page_id
order by fr.user_id, l.page_id;`;

export const friendLikedPagePicks: SqlProblemDef = {
  id: 'friend-liked-page-picks',
  title: 'Page suggestions for every user from friends’ likes',
  catalogueIds: ['lc1892'],
  interpreted: false,
  area: 11,
  concepts: [
    'UNION turns a one-way pair table into both directions',
    'UNION removes a pair stored twice',
    'anti-join drops pages the user already likes',
    'COUNT per user and page',
  ],
  tables: [
    {
      name: 'friendship',
      meaning: 'Friendships on a neighbourhood community board. A row means the two members are friends with each other, whichever column each is in.',
      columns: [
        { name: 'user1_id', type: 'integer', primaryKey: true, meaning: 'One member of the friendship.' },
        { name: 'user2_id', type: 'integer', primaryKey: true, meaning: 'The other member of the friendship.' },
      ],
    },
    {
      name: 'likes',
      meaning: 'Which community pages (a market, a book swap, a cycling group…) each member has liked.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The member who liked the page.' },
        { name: 'page_id', type: 'integer', primaryKey: true, meaning: 'The page that was liked.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Members 1 to 4 form a square of friendships and 5–6 are a separate pair. User 1 gets page 503 from two friends and 504 from one, but not 502, which they already like; user 6 gets nothing.',
      rows: {
        friendship: [
          [1, 2],
          [1, 3],
          [2, 4],
          [3, 4],
          [5, 6],
        ],
        likes: [
          [1, 501],
          [1, 502],
          [2, 502],
          [2, 503],
          [3, 503],
          [3, 504],
          [4, 501],
          [4, 503],
          [5, 505],
          [6, 505],
          [6, 506],
        ],
      },
    },
    {
      id: 'pair-stored-twice',
      name: 'A friendship stored in both directions',
      why: 'Members 7 and 8 appear as (7, 8) and (8, 7). Friend 8 must still count once, so page 600 has two friend likes for user 7 (from 8 and 9), not three.',
      rows: {
        friendship: [
          [7, 8],
          [8, 7],
          [7, 9],
        ],
        likes: [
          [8, 600],
          [9, 600],
          [9, 601],
        ],
      },
    },
    {
      id: 'nothing-new',
      name: 'Friends like only what the user likes',
      why: 'Members 10 and 11 like exactly the same pages, so every friend like is already liked and there is nothing to suggest.',
      rows: {
        friendship: [[10, 11]],
        likes: [
          [10, 700],
          [11, 700],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'page_id', 'friends_likes'],
      rows: [[1, 503, 2], [1, 504, 1], [2, 501, 2], [3, 501, 2], [3, 502, 1], [4, 502, 1], [4, 504, 1], [5, 506, 1]],
    },
    'pair-stored-twice': {
      columns: ['user_id', 'page_id', 'friends_likes'],
      rows: [[7, 600, 2], [7, 601, 1]],
    },
    'nothing-new': {
      columns: ['user_id', 'page_id', 'friends_likes'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named temporary result, friends, that lists each friendship from both sides.',
      why: 'A row (1, 2) makes 1 a friend of 2 and 2 a friend of 1, and suggestions are needed for both members.',
      how: 'The five sample rows become ten (user_id, friend_id) pairs, such as (1, 2) and (2, 1).',
      alternatives: 'Joining likes on either column with OR and picking the other member with CASE avoids the CTE.',
      tradeoff: 'The CTE makes the symmetric relation explicit, but the trace cannot draw a WITH statement.',
      when: 'Any question about undirected relationships stored as one directed row.',
    },
    {
      line: 2,
      what: 'Takes each friendship as stored: user1 is the user and user2 is the friend.',
      why: 'This is the first of the two directions every friendship has.',
      how: 'Row (5, 6) gives user 5 the friend 6.',
      alternatives: 'Using UNION ALL here would keep duplicates when a pair is stored twice.',
      tradeoff: 'Naming the columns in the first branch names the CTE’s columns for both branches.',
      when: 'Building the forward half of a symmetric relation.',
    },
    {
      line: 3,
      what: 'Combines the two directions and removes any pair that appears twice.',
      why: 'If a friendship is stored as both (7, 8) and (8, 7), both directions would otherwise appear twice.',
      how: 'In the pair-stored-twice case, (7, 8) arrives from both branches and UNION keeps it once.',
      alternatives: 'UNION ALL followed by count(distinct friend_id) would fix the count instead of the list.',
      tradeoff: 'UNION costs a de-duplication step but makes every later count correct without extra care.',
      when: 'Merging two lists that may overlap when duplicates must not be counted.',
    },
    {
      line: 4,
      what: 'Takes each friendship the other way round: user2 is the user and user1 is the friend.',
      why: 'This is the second direction, so member 2 also learns that member 1 is a friend.',
      how: 'Row (5, 6) now also gives user 6 the friend 5.',
      alternatives: 'A table that already stored both directions would not need this branch.',
      tradeoff: 'Swapping the columns doubles the rows, which is cheap compared with missing half the friends.',
      when: 'Making any one-way pair table symmetric.',
    },
    {
      line: 6,
      what: 'Returns the user, the suggested page and how many of their friends like it.',
      why: 'These are the three columns the question asks for, one row per user and page.',
      how: 'For user 1 and page 503 two friend rows survive, from friends 2 and 3, so friends_likes is 2.',
      alternatives: 'count(distinct fr.friend_id) would also protect against duplicates if UNION ALL were used.',
      tradeoff: 'count(*) is correct because UNION already guarantees each friend appears once per user.',
      when: 'Counting supporting rows behind each recommendation.',
    },
    {
      line: 7,
      what: 'Reads every (user, friend) pair from the CTE, calling it fr.',
      why: 'Suggestions come from friends, so the friend list drives the query.',
      how: 'The sample gives ten pairs, two for each stored friendship.',
      alternatives: 'Starting from likes and finding who is friends with the liker is the same join turned around.',
      tradeoff: 'Starting from friendships keeps the user who gets the suggestion in plain view.',
      when: 'Recommendations based on a social graph.',
    },
    {
      line: 8,
      what: 'Attaches every page each friend likes.',
      why: 'Every page liked by at least one friend is a candidate suggestion.',
      how: 'User 1’s friend 2 brings pages 502 and 503; friend 3 brings 503 and 504.',
      alternatives: 'A LEFT JOIN is not needed: a friend with no likes contributes no candidate.',
      tradeoff: 'The inner join multiplies rows by likes per friend, which the GROUP BY later folds.',
      when: 'Expanding each relation to the items attached to the other side.',
    },
    {
      line: 9,
      what: 'Looks for the same page among the user’s own likes, keeping the row even when there is none.',
      why: 'Pages the user already likes must not be suggested, and the LEFT JOIN marks them.',
      how: 'For user 1 and page 502 the own like (1, 502) is found; for page 503 own is NULL.',
      alternatives: 'NOT EXISTS (select 1 from likes m where m.user_id = fr.user_id and m.page_id = l.page_id) says the same.',
      tradeoff: 'The anti-join is drawable in plain SELECTs; NOT EXISTS reads closer to the English.',
      when: 'Excluding items a person already has.',
    },
    {
      line: 10,
      what: 'Keeps only candidates the user does not already like.',
      why: 'A NULL own row means no matching like was found for that user and page.',
      how: 'User 1’s rows for page 502 are removed, while those for 503 and 504 stay.',
      alternatives: 'Testing own.page_id is null works too, because both key columns are NOT NULL.',
      tradeoff: 'Testing a NOT NULL key column of the right table is the reliable anti-join test.',
      when: 'Completing any LEFT JOIN … IS NULL anti-join.',
    },
    {
      line: 11,
      what: 'Makes one group per user and suggested page.',
      why: 'friends_likes is the number of friend rows behind each user and page pair.',
      how: 'User 3 has two rows for page 501 (from friends 1 and 4), which become one group.',
      alternatives: 'Grouping by more columns would split the count; these two are exactly the output key.',
      tradeoff: 'Grouping collapses the friend detail, which is fine because only the count is reported.',
      when: 'Counting how many sources support each pair.',
    },
    {
      line: 12,
      what: 'Lists suggestions by user and page and ends the statement.',
      why: 'Any order is accepted; sorting makes each user’s suggestions sit together.',
      how: 'User 1’s pages 503 and 504 come first, then user 2’s page 501.',
      alternatives: 'Ordering by friends_likes desc within each user would rank the best suggestions first.',
      tradeoff: 'Key order is neutral and stable for checking against the expected rows.',
      when: 'Presenting grouped results for review.',
    },
  ],
  alternatives: [
    {
      name: 'One SELECT with an OR join',
      sql: `select case when f.user1_id = l.user_id then f.user2_id else f.user1_id end as user_id,
       l.page_id,
       count(distinct l.user_id) as friends_likes
from friendship f
join likes l on l.user_id = f.user1_id or l.user_id = f.user2_id
where not exists (
  select 1 from likes m
  where m.user_id = case when f.user1_id = l.user_id then f.user2_id else f.user1_id end
    and m.page_id = l.page_id
)
group by 1, 2
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: 'Each like is matched to friendships that contain the liker, and CASE picks the other member as the user. count(distinct l.user_id) counts each friend once even when a pair is stored twice.',
      readability: 'Harder to follow: the CASE expression appears twice.',
      performance: 'An OR join is often slower than two simple equality joins.',
      prefer: 'The CTE; this form only shows that a single SELECT is possible.',
    },
    {
      name: 'Only one direction',
      sql: `select f.user1_id as user_id, l.page_id, count(*) as friends_likes
from friendship f
join likes l on l.user_id = f.user2_id
left join likes own on own.user_id = f.user1_id and own.page_id = l.page_id
where own.user_id is null
group by f.user1_id, l.page_id
order by f.user1_id, l.page_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Only the member in user1_id gets suggestions, and only from the member in user2_id. In the sample user 4, who never appears in the first column, gets no suggestions at all, and user 2 loses the like of friend 1. When every pair is also stored reversed, as in the pair-stored-twice case, it happens to give the right answer.',
      readability: 'Simple, but treats friendship as one-way.',
      performance: 'Half the rows.',
      prefer: 'The reference: friendship goes both ways.',
    },
  ],
  debugging: [
    {
      name: 'UNION ALL double-counts a twice-stored pair',
      sql: `with friends as (
  select user1_id as user_id, user2_id as friend_id from friendship
  union all
  select user2_id, user1_id from friendship
)
select fr.user_id, l.page_id, count(*) as friends_likes
from friends fr
join likes l on l.user_id = fr.friend_id
left join likes own on own.user_id = fr.user_id and own.page_id = l.page_id
where own.user_id is null
group by fr.user_id, l.page_id;`,
      errorPattern: null,
      differsOn: ['pair-stored-twice'],
      what: 'No error; user 7’s page 600 shows 3 friend likes instead of 2.',
      where: 'UNION ALL in the friends CTE.',
      why: 'The pair 7–8 is stored both ways, so each branch produces (7, 8) and UNION ALL keeps both copies.',
      diagnose: 'A count is higher than the number of distinct friends who like the page.',
      fix: 'Use UNION, or count(distinct fr.friend_id).',
      prevent: 'When merging relations that may overlap, decide explicitly whether duplicates are allowed.',
    },
    {
      name: 'Forgetting the user’s own likes',
      sql: `with friends as (
  select user1_id as user_id, user2_id as friend_id from friendship
  union
  select user2_id, user1_id from friendship
)
select fr.user_id, l.page_id, count(*) as friends_likes
from friends fr
join likes l on l.user_id = fr.friend_id
group by fr.user_id, l.page_id;`,
      errorPattern: null,
      differsOn: ['sample', 'nothing-new'],
      what: 'No error, but users are offered pages they already like.',
      where: 'The anti-join against the user’s own likes is missing.',
      why: 'Every friend like becomes a candidate, including page 502 for user 1, who already likes it.',
      diagnose: 'Look for a suggested (user, page) pair that is also in likes.',
      fix: 'LEFT JOIN likes for the user and keep only rows where it found nothing.',
      prevent: 'Recommendations always need a “not already owned” check.',
    },
  ],
  experiments: [
    {
      name: 'User 1 likes page 503',
      hypothesis: 'Once user 1 likes 503 it disappears from their suggestions, and nobody else gains a suggestion because friends 2 and 3 already like 503.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into likes (user_id, page_id) values (1, 503)'],
      why: 'The anti-join now finds (1, 503); users 2 and 3 already like 503, so nothing is added for them.',
      conclusion: 'A user’s own likes remove suggestions; they never add to their own list.',
      changesResult: true,
    },
    {
      name: 'Store a friendship again, reversed',
      hypothesis: 'Adding (2, 1) next to (1, 2) changes nothing, because UNION merges the two directions.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friendship (user1_id, user2_id) values (2, 1)'],
      why: 'Both rows produce the same (1, 2) and (2, 1) pairs in the CTE, and UNION keeps one of each.',
      conclusion: 'With UNION the answer does not depend on how many times a friendship is stored.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood community board wants to suggest local pages to each member, based on what their friends like, and show how many friends like each suggestion.',
    statement: 'Friendship is mutual: a row (a, b) makes a and b friends of each other. For every member, suggest each page liked by at least one of their friends that the member does not like yet. Return user_id, page_id and friends_likes, the number of the member’s friends who like the page, in any order.',
    objective: 'Make a one-way pair table symmetric with UNION, then anti-join and count.',
    assumptions: ['A friendship may be stored once in either direction, or in both directions; it still counts once.', 'Members with no suggestions do not appear.'],
    intuition: 'List every (member, friend) pair both ways, attach the friend’s likes, throw away pages the member already likes, then count friends per member and page.',
    construction: ['Build both directions of every friendship with UNION.', 'Join the friend’s likes.', 'LEFT JOIN the member’s own likes and keep the misses.', 'Group by member and page and count.'],
    processing: 'WITH friends (UNION) → FROM friends JOIN likes → LEFT JOIN own likes → WHERE own IS NULL → GROUP BY user, page → COUNT → ORDER BY.',
    complexity: 'Proportional to the number of (friend, like) pairs, about O(F × L / users) on average, plus the de-duplication done by UNION.',
    mistakes: ['Using only one direction of the friendship.', 'Suggesting pages the user already likes.', 'UNION ALL when a friendship can be stored twice.'],
    hints: ['If (1, 2) is a row, who gets suggestions from whom?', 'How do you find rows with no match in another table?', 'What does UNION do that UNION ALL does not?'],
    edgeCases: ['A friendship stored in both directions.', 'A member who already likes everything their friends like.', 'A member with no friends.', 'Nothing to suggest: empty.'],
    postgresNotes: ['UNION and UNION ALL work the same in MySQL and PostgreSQL; MySQL before 8.0 had no CTEs and needed a derived table instead.'],
    practice: 'Return only each member’s single most-liked suggestion.',
  },
};
