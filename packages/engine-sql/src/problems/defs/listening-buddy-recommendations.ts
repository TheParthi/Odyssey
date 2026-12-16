import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.user_id, b.user_id as recommended_id
from listens a
join listens b on b.song_id = a.song_id and b.day = a.day and b.user_id <> a.user_id
where not exists (select 1 from friendship f
                  where (f.user1_id = a.user_id and f.user2_id = b.user_id)
                     or (f.user1_id = b.user_id and f.user2_id = a.user_id))
group by a.user_id, b.user_id, a.day
having count(distinct a.song_id) >= 3
order by a.user_id, recommended_id;`;

export const listeningBuddyRecommendations: SqlProblemDef = {
  id: 'listening-buddy-recommendations',
  title: 'Recommend listeners with the same taste on the same day',
  catalogueIds: ['lc1917'],
  interpreted: false,
  area: 11,
  concepts: [
    'self-join pairs two listeners on the same song and day',
    'COUNT(DISTINCT) ignores repeated plays',
    'NOT EXISTS checks friendship in both column orders',
    'DISTINCT removes a pair that qualifies on several days',
  ],
  tables: [
    {
      name: 'listens',
      meaning: 'Plays logged by a music streaming app. A user who plays the same song twice in a day has two identical rows, so the table has no key.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The listener.' },
        { name: 'song_id', type: 'integer', meaning: 'The song that was played.' },
        { name: 'day', type: 'date', meaning: 'The day the song was played.' },
      ],
    },
    {
      name: 'friendship',
      meaning: 'Friendships between app users, each stored once with the smaller user id first.',
      columns: [
        { name: 'user1_id', type: 'integer', primaryKey: true, meaning: 'The smaller user id of the two friends.' },
        { name: 'user2_id', type: 'integer', primaryKey: true, meaning: 'The larger user id of the two friends.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 1, 2 and 3 all play songs 11, 12 and 13 on 4 March. Users 1 and 2 are already friends, so only the pairs with user 3 are recommended, both ways. User 4 plays the same songs but one on another day.',
      rows: {
        listens: [
          [1, 11, '2024-03-04'],
          [1, 12, '2024-03-04'],
          [1, 13, '2024-03-04'],
          [2, 11, '2024-03-04'],
          [2, 12, '2024-03-04'],
          [2, 13, '2024-03-04'],
          [3, 13, '2024-03-04'],
          [3, 12, '2024-03-04'],
          [3, 11, '2024-03-04'],
          [4, 11, '2024-03-04'],
          [4, 12, '2024-03-04'],
          [4, 13, '2024-03-05'],
        ],
        friendship: [[1, 2]],
      },
    },
    {
      id: 'repeats-and-two-days',
      name: 'Repeated plays, two qualifying days, and friends',
      why: 'Users 5 and 6 replay song 21 but share only two different songs. Users 7 and 8 qualify on two days and must be listed once per direction. Friends 9 and 10 must be excluded in both directions.',
      rows: {
        listens: [
          [5, 21, '2024-06-01'],
          [5, 21, '2024-06-01'],
          [5, 22, '2024-06-01'],
          [6, 21, '2024-06-01'],
          [6, 21, '2024-06-01'],
          [6, 22, '2024-06-01'],
          [7, 31, '2024-06-02'],
          [7, 32, '2024-06-02'],
          [7, 33, '2024-06-02'],
          [8, 31, '2024-06-02'],
          [8, 32, '2024-06-02'],
          [8, 33, '2024-06-02'],
          [7, 31, '2024-06-09'],
          [7, 32, '2024-06-09'],
          [7, 33, '2024-06-09'],
          [8, 31, '2024-06-09'],
          [8, 32, '2024-06-09'],
          [8, 33, '2024-06-09'],
          [9, 41, '2024-06-03'],
          [9, 42, '2024-06-03'],
          [9, 43, '2024-06-03'],
          [10, 41, '2024-06-03'],
          [10, 42, '2024-06-03'],
          [10, 43, '2024-06-03'],
        ],
        friendship: [[9, 10]],
      },
    },
    {
      id: 'no-match',
      name: 'Close, but nobody qualifies',
      why: 'Users 12 and 13 share only two songs on the same day, and users 14 and 15 share three but are already friends, so nobody is recommended and the answer is empty.',
      rows: {
        listens: [
          [12, 51, '2024-08-10'],
          [12, 52, '2024-08-10'],
          [12, 53, '2024-08-10'],
          [13, 51, '2024-08-10'],
          [13, 52, '2024-08-10'],
          [13, 54, '2024-08-10'],
          [14, 61, '2024-08-11'],
          [14, 62, '2024-08-11'],
          [14, 63, '2024-08-11'],
          [15, 61, '2024-08-11'],
          [15, 62, '2024-08-11'],
          [15, 63, '2024-08-11'],
        ],
        friendship: [[14, 15]],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'recommended_id'],
      rows: [[1, 3], [2, 3], [3, 1], [3, 2]],
    },
    'repeats-and-two-days': {
      columns: ['user_id', 'recommended_id'],
      rows: [[7, 8], [8, 7]],
    },
    'no-match': {
      columns: ['user_id', 'recommended_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each listener and the listener recommended to them, once per pair and direction.',
      why: 'A pair that qualifies on two days would otherwise appear twice, and the question forbids duplicates.',
      how: 'In the sample this produces (1, 3), (2, 3), (3, 1) and (3, 2).',
      alternatives: 'Wrapping the grouped query and selecting DISTINCT outside it is the same thing in two levels.',
      tradeoff: 'DISTINCT on top of GROUP BY is compact but easy to overlook when reading the query.',
      when: 'When a grouping is finer (per day) than the rows the answer should contain (per pair).',
    },
    {
      line: 2,
      what: 'Reads every play as the first listener’s play, calling the table a.',
      why: 'Every recommendation starts from one listener and a song they played on a day.',
      how: 'The sample has twelve plays by users 1 to 4.',
      alternatives: 'Removing repeated plays first with a DISTINCT subquery would shrink the join.',
      tradeoff: 'Joining the raw rows is simpler; COUNT(DISTINCT) later makes repeats harmless.',
      when: 'Pairing people by shared activity.',
    },
    {
      line: 3,
      what: 'Pairs each play with another user’s play of the same song on the same day.',
      why: 'Only songs heard by both listeners on one day count towards the three.',
      how: 'User 1’s play of song 11 on 4 March pairs with the plays of users 2, 3 and 4 that day.',
      alternatives: 'a.user_id < b.user_id would build each pair once, but then both directions must be added back.',
      tradeoff: 'Using <> produces both directions directly, at the cost of twice as many join rows.',
      when: 'Self-joins that need ordered pairs in both directions.',
    },
    {
      line: 4,
      what: 'Drops the pair if a friendship row links the two listeners.',
      why: 'Recommendations are only for people who are not friends yet.',
      how: 'Friendship (1, 2) removes the pairs of users 1 and 2 in the sample.',
      alternatives: 'A LEFT JOIN to friendship with an IS NULL test is the anti-join form of this check.',
      tradeoff: 'NOT EXISTS keeps the friendship test separate from the counting join.',
      when: 'Excluding pairs that already have a relationship.',
    },
    {
      line: 5,
      what: 'Matches a friendship stored with the first listener in user1_id.',
      why: 'Friendships are stored once, smaller id first, so this matches when a is the smaller id.',
      how: 'For a = 1 and b = 2 the row (1, 2) matches directly.',
      alternatives: 'least(a.user_id, b.user_id) and greatest(...) would compare with one condition.',
      tradeoff: 'Two explicit conditions are longer but do not depend on how pairs are stored.',
      when: 'Looking up a symmetric relation stored in one direction.',
    },
    {
      line: 6,
      what: 'Matches a friendship stored with the second listener in user1_id.',
      why: 'For a = 2 and b = 1 the stored row is still (1, 2), so the reversed test is needed.',
      how: 'Without this line the pair (10, 9) in the second case would slip through.',
      alternatives: 'A friends list built with UNION of both directions would let one condition suffice.',
      tradeoff: 'Checking both orders costs one OR but makes the direction of the pair irrelevant.',
      when: 'Any time ordered pairs are compared with unordered stored pairs.',
    },
    {
      line: 7,
      what: 'Makes one group per listener, recommended listener and day.',
      why: 'The three songs must be heard on the same day, so the day is part of the group.',
      how: 'In the second case users 7 and 8 form one group for 2 June and another for 9 June.',
      alternatives: 'Grouping without the day would add up songs heard on different days.',
      tradeoff: 'Grouping per day is what forces the later DISTINCT.',
      when: 'Counting shared items within a time window.',
    },
    {
      line: 8,
      what: 'Keeps a group only when at least three different songs were shared.',
      why: 'Repeated plays of the same song must count once.',
      how: 'Users 5 and 6 have five joined rows but only two distinct songs, 21 and 22, so they fail.',
      alternatives: 'count(*) >= 3 would wrongly pass users 5 and 6 because of the repeated plays.',
      tradeoff: 'COUNT(DISTINCT) needs a sort or hash per group but gives the true number of songs.',
      when: 'Counting distinct items in data that can contain duplicates.',
    },
    {
      line: 9,
      what: 'Sorts the recommendations and ends the statement.',
      why: 'Any order is accepted; sorting groups each listener’s recommendations together.',
      how: 'User 1’s recommendation 3 is listed first, then user 2’s, then user 3’s two.',
      alternatives: 'ORDER BY 1, 2 refers to the same output columns by position.',
      tradeoff: 'With DISTINCT, ORDER BY may only use selected columns, which these are.',
      when: 'Presenting pairs in a stable order for checking.',
    },
  ],
  alternatives: [
    {
      name: 'Both friendship directions from a CTE',
      sql: `with friends as (
  select user1_id, user2_id from friendship
  union all
  select user2_id, user1_id from friendship
)
select distinct a.user_id, b.user_id as recommended_id
from listens a
join listens b on b.song_id = a.song_id and b.day = a.day and b.user_id <> a.user_id
left join friends f on f.user1_id = a.user_id and f.user2_id = b.user_id
where f.user1_id is null
group by a.user_id, b.user_id, a.day
having count(distinct a.song_id) >= 3
order by a.user_id, recommended_id;`,
      verdict: 'equivalent',
      explanation: 'The CTE lists every friendship both ways, so one LEFT JOIN … IS NULL test removes friends regardless of order.',
      readability: 'The friendship test is a single equality join.',
      performance: 'Similar; the CTE is tiny.',
      prefer: 'Either; the reference stays a single drawable SELECT.',
    },
    {
      name: 'Without DISTINCT',
      sql: `select a.user_id, b.user_id as recommended_id
from listens a
join listens b on b.song_id = a.song_id and b.day = a.day and b.user_id <> a.user_id
where not exists (select 1 from friendship f
                  where (f.user1_id = a.user_id and f.user2_id = b.user_id)
                     or (f.user1_id = b.user_id and f.user2_id = a.user_id))
group by a.user_id, b.user_id, a.day
having count(distinct a.song_id) >= 3
order by a.user_id, recommended_id;`,
      verdict: 'differs',
      differsOn: ['repeats-and-two-days'],
      explanation: 'Users 7 and 8 qualify on 2 June and on 9 June, so each direction appears twice.',
      readability: 'Looks complete.',
      performance: 'Skips one de-duplication.',
      prefer: 'The reference: the output must not repeat a recommendation.',
    },
  ],
  debugging: [
    {
      name: 'Counting plays instead of songs',
      sql: `select distinct a.user_id, b.user_id as recommended_id
from listens a
join listens b on b.song_id = a.song_id and b.day = a.day and b.user_id <> a.user_id
where not exists (select 1 from friendship f
                  where (f.user1_id = a.user_id and f.user2_id = b.user_id)
                     or (f.user1_id = b.user_id and f.user2_id = a.user_id))
group by a.user_id, b.user_id, a.day
having count(*) >= 3;`,
      errorPattern: null,
      differsOn: ['repeats-and-two-days'],
      what: 'No error, but users 5 and 6 are recommended to each other.',
      where: 'count(*) in HAVING.',
      why: 'Both replayed song 21, so the join makes 2 × 2 = 4 rows for it, and count(*) reaches 5 with only two songs.',
      diagnose: 'Check a recommended pair by listing their distinct shared songs for that day.',
      fix: 'Use count(distinct a.song_id).',
      prevent: 'When a table allows duplicates, count distinct values, not rows.',
    },
    {
      name: 'Checking friendship in one order only',
      sql: `select distinct a.user_id, b.user_id as recommended_id
from listens a
join listens b on b.song_id = a.song_id and b.day = a.day and b.user_id <> a.user_id
where not exists (select 1 from friendship f
                  where f.user1_id = a.user_id and f.user2_id = b.user_id)
group by a.user_id, b.user_id, a.day
having count(distinct a.song_id) >= 3;`,
      errorPattern: null,
      differsOn: ['sample', 'repeats-and-two-days', 'no-match'],
      what: 'No error, but the larger friend is recommended the smaller one, such as user 2 getting user 1.',
      where: 'The NOT EXISTS condition tests only (a, b), not (b, a).',
      why: 'Friendships are stored once with the smaller id first, so the pair (2, 1) never matches a row.',
      diagnose: 'Look for a recommended pair that is in friendship with the columns swapped.',
      fix: 'Test both (a, b) and (b, a), or build both directions with UNION ALL.',
      prevent: 'Whenever pairs are stored in one order, compare with both orders.',
    },
  ],
  experiments: [
    {
      name: 'Users 1 and 3 become friends',
      hypothesis: 'Adding friendship (1, 3) removes both (1, 3) and (3, 1) from the recommendations.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friendship (user1_id, user2_id) values (1, 3)'],
      why: 'The NOT EXISTS test now finds the friendship for the pair in either direction.',
      conclusion: 'One stored row blocks both directions because the test checks both orders.',
      changesResult: true,
    },
    {
      name: 'User 4 plays song 13 on the right day',
      hypothesis: 'Once user 4 plays song 13 on 4 March, users 1, 2 and 3 are all recommended to user 4 and the other way round.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into listens (user_id, song_id, day) values (4, 13, '2024-03-04')"],
      why: 'User 4 now shares three different songs with each of them on the same day, and is friends with nobody.',
      conclusion: 'The same-day rule is what kept user 4 out; the songs were already right.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A music streaming app wants to suggest new friends: people who listen to the same music on the same day as you but are not your friends yet.',
    statement: 'Recommend user y to user x when x and y are not friends and both listened to at least three of the same different songs on the same day. Recommendations go one way, so a qualifying pair gives both (x, y) and (y, x). Return user_id and recommended_id with no duplicate rows, in any order.',
    objective: 'Self-join a table with duplicates, count distinct shared items per day, and exclude existing relationships in both directions.',
    assumptions: ['Friendships are stored once with user1_id < user2_id.', 'Repeated plays of a song on one day count as one song.'],
    intuition: 'Line up two listeners’ plays of the same song on the same day, count how many different songs they share that day, and keep pairs who share three or more and are not friends.',
    construction: ['Self-join listens on song, day and different user.', 'Remove pairs that are friends, checking both orders.', 'Group by the two users and the day and require three distinct songs.', 'Remove repeats with DISTINCT.'],
    processing: 'FROM listens a JOIN listens b → WHERE NOT EXISTS friendship → GROUP BY users, day → HAVING COUNT(DISTINCT song) ≥ 3 → SELECT DISTINCT → ORDER BY.',
    complexity: 'The self-join is the cost: for each song and day it pairs every listener with every other, so it grows with the square of listeners per song and day.',
    mistakes: ['count(*) instead of count(distinct song_id).', 'Checking friendship in only one order.', 'Forgetting DISTINCT when a pair qualifies on several days.'],
    hints: ['What does joining listens to itself on song and day give you?', 'What happens to the count when someone plays a song twice?', 'If (1, 2) is stored, how do you know 2 and 1 are friends?'],
    edgeCases: ['Repeated plays of one song.', 'The same pair qualifying on two days.', 'Three shared songs spread over two days.', 'Friends who would otherwise qualify.', 'Nobody qualifies: empty.'],
    postgresNotes: ['The query is standard SQL and runs the same in MySQL 8 and PostgreSQL; in PostgreSQL, ORDER BY with SELECT DISTINCT may only use selected columns or their aliases.'],
    practice: 'Also return how many days each recommended pair qualified on.',
  },
};
