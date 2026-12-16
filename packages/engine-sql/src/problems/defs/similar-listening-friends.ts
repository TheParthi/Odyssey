import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct f.user1_id, f.user2_id
from friendship f
join listens a on a.user_id = f.user1_id
join listens b on b.user_id = f.user2_id and b.song_id = a.song_id and b.day = a.day
group by f.user1_id, f.user2_id, a.day
having count(distinct a.song_id) >= 3
order by f.user1_id, f.user2_id;`;

export const similarListeningFriends: SqlProblemDef = {
  id: 'similar-listening-friends',
  title: 'Friends who listen to the same songs on the same day',
  catalogueIds: ['lc1919'],
  interpreted: false,
  area: 11,
  concepts: [
    'start from the friendship and join each friend’s plays',
    'matching song and day across two copies of one table',
    'COUNT(DISTINCT) ignores repeated plays',
    'DISTINCT removes a pair that qualifies on several days',
  ],
  tables: [
    {
      name: 'listens',
      meaning: 'Plays logged by a podcast-and-music app. Playing the same song twice on one day leaves two identical rows, so the table has no key.',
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
      why: 'Friends 1 and 2 share songs 71, 72 and 73 on 14 February and are similar. User 3 shares them too but is not friends with 1 or 2, and friend 4 played song 73 a day later.',
      rows: {
        listens: [
          [1, 71, '2024-02-14'],
          [1, 72, '2024-02-14'],
          [1, 73, '2024-02-14'],
          [1, 74, '2024-02-14'],
          [2, 73, '2024-02-14'],
          [2, 71, '2024-02-14'],
          [2, 72, '2024-02-14'],
          [3, 71, '2024-02-14'],
          [3, 72, '2024-02-14'],
          [3, 73, '2024-02-14'],
          [4, 71, '2024-02-14'],
          [4, 72, '2024-02-14'],
          [4, 73, '2024-02-15'],
        ],
        friendship: [
          [1, 2],
          [1, 4],
          [3, 4],
        ],
      },
    },
    {
      id: 'repeats-and-two-days',
      name: 'Repeated plays and two qualifying days',
      why: 'Friends 5 and 6 replay song 81 but share only two different songs, so they are not similar. Friends 7 and 8 share three songs on two separate days and must be listed only once.',
      rows: {
        listens: [
          [5, 81, '2024-07-01'],
          [5, 81, '2024-07-01'],
          [5, 82, '2024-07-01'],
          [6, 81, '2024-07-01'],
          [6, 81, '2024-07-01'],
          [6, 82, '2024-07-01'],
          [7, 91, '2024-07-02'],
          [7, 92, '2024-07-02'],
          [7, 93, '2024-07-02'],
          [8, 91, '2024-07-02'],
          [8, 92, '2024-07-02'],
          [8, 93, '2024-07-02'],
          [7, 91, '2024-07-20'],
          [7, 92, '2024-07-20'],
          [7, 93, '2024-07-20'],
          [8, 91, '2024-07-20'],
          [8, 92, '2024-07-20'],
          [8, 93, '2024-07-20'],
        ],
        friendship: [
          [5, 6],
          [7, 8],
        ],
      },
    },
    {
      id: 'no-similar-friends',
      name: 'No similar friends',
      why: 'Friends 11 and 12 share only two songs that day, while 13 and 14 share three but are not friends, so the answer is empty.',
      rows: {
        listens: [
          [11, 101, '2024-09-09'],
          [11, 102, '2024-09-09'],
          [11, 103, '2024-09-09'],
          [12, 101, '2024-09-09'],
          [12, 102, '2024-09-09'],
          [13, 111, '2024-09-10'],
          [13, 112, '2024-09-10'],
          [13, 113, '2024-09-10'],
          [14, 111, '2024-09-10'],
          [14, 112, '2024-09-10'],
          [14, 113, '2024-09-10'],
        ],
        friendship: [[11, 12]],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user1_id', 'user2_id'],
      rows: [[1, 2]],
    },
    'repeats-and-two-days': {
      columns: ['user1_id', 'user2_id'],
      rows: [[7, 8]],
    },
    'no-similar-friends': {
      columns: ['user1_id', 'user2_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each similar pair of friends once, smaller id first.',
      why: 'A pair can qualify on several days, and DISTINCT keeps only one row per pair.',
      how: 'In the sample only the friendship (1, 2) survives, giving the single row 1, 2.',
      alternatives: 'An EXISTS test per friendship avoids DISTINCT because each friendship row is read once.',
      tradeoff: 'DISTINCT is short, but readers must notice that the grouping is per day.',
      when: 'When the grouping is finer than the rows the answer should list.',
    },
    {
      line: 2,
      what: 'Reads every friendship, calling the table f.',
      why: 'Only friends can be similar, so friendships drive the query and keep the stored id order.',
      how: 'The sample has three friendships: (1, 2), (1, 4) and (3, 4).',
      alternatives: 'Starting from a self-join of listens would also find non-friends, who must then be removed.',
      tradeoff: 'Starting from friendship limits the join to pairs that can appear in the answer.',
      when: 'Testing a property of existing pairs.',
    },
    {
      line: 3,
      what: 'Attaches every play of the first friend.',
      why: 'Each shared song starts as a play by user1_id.',
      how: 'Friendship (1, 2) gets user 1’s four plays, songs 71 to 74 on 14 February.',
      alternatives: 'Removing repeated plays first with a DISTINCT subquery would shrink this join.',
      tradeoff: 'Joining raw plays is simpler; COUNT(DISTINCT) later makes repeats harmless.',
      when: 'Expanding a pair into the activity of one side.',
    },
    {
      line: 4,
      what: 'Keeps only plays of the same song on the same day by the second friend.',
      why: 'A song counts only if both friends played it on the same day.',
      how: 'User 1’s plays of 71, 72 and 73 find user 2’s plays; song 74 finds none and drops out.',
      alternatives: 'Matching on song alone would mix plays from different days, which the rule forbids.',
      tradeoff: 'An inner join drops unmatched plays, which is exactly what is wanted here.',
      when: 'Finding shared items between two members of a pair.',
    },
    {
      line: 5,
      what: 'Makes one group per friendship and day.',
      why: 'The three songs must be shared within a single day, so the day is part of the group.',
      how: 'Friends 7 and 8 form one group for 2 July and another for 20 July.',
      alternatives: 'Grouping without the day would add up songs shared on different days.',
      tradeoff: 'Grouping by day is correct but creates the duplicates that DISTINCT removes.',
      when: 'Counting shared items within a time window.',
    },
    {
      line: 6,
      what: 'Keeps a group only when at least three different songs were shared that day.',
      why: 'Repeated plays of one song must count once.',
      how: 'Friends 5 and 6 produce five joined rows but only songs 81 and 82, so they fail.',
      alternatives: 'count(*) >= 3 would wrongly pass friends 5 and 6 because of their repeated plays.',
      tradeoff: 'COUNT(DISTINCT) costs a little more per group but gives the true number of songs.',
      when: 'Counting distinct items in data with duplicates.',
    },
    {
      line: 7,
      what: 'Sorts the pairs and ends the statement.',
      why: 'Any order is accepted; sorting keeps the output stable and easy to check.',
      how: 'The sample has one row, so the order shows only in larger datasets.',
      alternatives: 'ORDER BY 1, 2 is the same order written by position.',
      tradeoff: 'With DISTINCT, ORDER BY must use selected columns, which these are.',
      when: 'Presenting pairs for review.',
    },
  ],
  alternatives: [
    {
      name: 'EXISTS per friendship',
      sql: `select f.user1_id, f.user2_id
from friendship f
where exists (
  select 1
  from listens a
  join listens b on b.song_id = a.song_id and b.day = a.day
  where a.user_id = f.user1_id and b.user_id = f.user2_id
  group by a.day
  having count(distinct a.song_id) >= 3
)
order by f.user1_id, f.user2_id;`,
      verdict: 'equivalent',
      explanation: 'Each friendship is kept if at least one day has three shared songs, so no pair can appear twice and DISTINCT is not needed.',
      readability: 'States the rule as a yes/no question per friendship.',
      performance: 'Can stop at the first qualifying day.',
      prefer: 'Either; the reference shows the grouping directly.',
    },
    {
      name: 'Without DISTINCT',
      sql: `select f.user1_id, f.user2_id
from friendship f
join listens a on a.user_id = f.user1_id
join listens b on b.user_id = f.user2_id and b.song_id = a.song_id and b.day = a.day
group by f.user1_id, f.user2_id, a.day
having count(distinct a.song_id) >= 3
order by f.user1_id, f.user2_id;`,
      verdict: 'differs',
      differsOn: ['repeats-and-two-days'],
      explanation: 'Friends 7 and 8 qualify on two days, so their pair is listed twice.',
      readability: 'Looks complete.',
      performance: 'Skips one de-duplication.',
      prefer: 'The reference: each pair must appear once.',
    },
  ],
  debugging: [
    {
      name: 'Counting plays instead of songs',
      sql: `select distinct f.user1_id, f.user2_id
from friendship f
join listens a on a.user_id = f.user1_id
join listens b on b.user_id = f.user2_id and b.song_id = a.song_id and b.day = a.day
group by f.user1_id, f.user2_id, a.day
having count(*) >= 3;`,
      errorPattern: null,
      differsOn: ['repeats-and-two-days'],
      what: 'No error, but friends 5 and 6 are reported as similar.',
      where: 'count(*) in HAVING.',
      why: 'Both played song 81 twice, so the join makes 2 × 2 = 4 rows for it, and with song 82 the count is 5.',
      diagnose: 'List the distinct songs a reported pair shared on that day; there are only two.',
      fix: 'Use count(distinct a.song_id).',
      prevent: 'When a table allows duplicate rows, count distinct values.',
    },
    {
      name: 'Grouping by the day only',
      sql: `select f.user1_id, f.user2_id
from friendship f
join listens a on a.user_id = f.user1_id
join listens b on b.user_id = f.user2_id and b.song_id = a.song_id and b.day = a.day
group by a.day
having count(distinct a.song_id) >= 3;`,
      errorPattern: 'column "f.user1_id" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'f.user1_id in SELECT while GROUP BY lists only a.day.',
      why: 'One day can hold several friendships, so PostgreSQL cannot pick a single user1_id for the group.',
      diagnose: 'The error names the column that is neither grouped nor aggregated.',
      fix: 'Group by f.user1_id, f.user2_id and a.day.',
      prevent: 'Every selected column that is not aggregated must be in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'Friend 4 plays song 73 on the 14th too',
      hypothesis: 'One more play by user 4 on 14 February makes friends 1 and 4 similar, and friends 3 and 4 as well.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into listens (user_id, song_id, day) values (4, 73, '2024-02-14')"],
      why: 'User 4 now shares 71, 72 and 73 with both user 1 and user 3 on the same day, and both pairs are friendships.',
      conclusion: 'The same-day rule, not the songs, kept user 4’s friendships out.',
      changesResult: true,
    },
    {
      name: 'A repeated play',
      hypothesis: 'User 2 playing song 71 again on the same day changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into listens (user_id, song_id, day) values (2, 71, '2024-02-14')"],
      why: 'The repeat adds join rows for song 71, but COUNT(DISTINCT) still sees three different songs.',
      conclusion: 'Counting distinct songs makes the answer immune to duplicate plays.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A podcast-and-music app wants to show “you and your friend have the same taste” badges to friends who listen to the same songs on the same day.',
    statement: 'Two friends are similar when they listened to at least three of the same different songs on the same day. Return each similar pair from friendship as user1_id, user2_id (smaller id first, as stored), once, in any order.',
    objective: 'Join both friends’ activity on song and day and count distinct shared songs per day.',
    assumptions: ['Friendships are stored once with user1_id < user2_id.', 'Repeated plays of a song on one day count as one song.'],
    intuition: 'For each friendship, line up the two friends’ plays of the same song on the same day, count different songs per day, and keep friendships with a day of three or more.',
    construction: ['Start from friendship.', 'Join the first friend’s plays, then the second friend’s plays of the same song and day.', 'Group by the friendship and day; require three distinct songs.', 'Remove repeats with DISTINCT.'],
    processing: 'FROM friendship → JOIN listens a → JOIN listens b on song and day → GROUP BY pair, day → HAVING COUNT(DISTINCT song) ≥ 3 → SELECT DISTINCT → ORDER BY.',
    complexity: 'For each friendship the join pairs the two friends’ plays of each song and day, roughly O(F × plays per user) with an index on user_id.',
    mistakes: ['count(*) instead of count(distinct song_id).', 'Ignoring the day, so songs from different days add up.', 'Forgetting DISTINCT when a pair qualifies on several days.'],
    hints: ['Why start from friendship rather than listens?', 'What should happen when the same song is played twice?', 'Why does the day belong in GROUP BY?'],
    edgeCases: ['Repeated plays of a song.', 'A pair qualifying on two days.', 'Shared songs spread across days.', 'Similar listeners who are not friends.', 'No similar friends: empty.'],
    postgresNotes: ['PostgreSQL requires every non-aggregated selected column in GROUP BY; MySQL without ONLY_FULL_GROUP_BY would silently pick a value.'],
    practice: 'Return each similar pair with the number of days on which they were similar.',
  },
};
