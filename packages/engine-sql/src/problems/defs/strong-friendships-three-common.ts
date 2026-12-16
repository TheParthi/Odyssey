import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.user1_id, f.user2_id, count(*) as common_friend
from friendship f
join friendship a on f.user1_id in (a.user1_id, a.user2_id)
join friendship b on f.user2_id in (b.user1_id, b.user2_id)
  and (case when a.user1_id = f.user1_id then a.user2_id else a.user1_id end)
    = (case when b.user1_id = f.user2_id then b.user2_id else b.user1_id end)
group by f.user1_id, f.user2_id
having count(*) >= 3
order by f.user1_id, f.user2_id;`;

export const strongFriendshipsThreeCommon: SqlProblemDef = {
  id: 'strong-friendships-three-common',
  title: 'Friendships backed by three shared friends',
  catalogueIds: ['lc1949'],
  interpreted: false,
  area: 11,
  concepts: ['a friendship stored once must be read from both sides', 'two joins that meet at a common friend', 'CASE to pick the other end of an edge', 'HAVING on a count'],
  tables: [
    {
      name: 'friendship',
      meaning: 'Friend links in a hiking club’s app. Each friendship is stored once, with the smaller member number first.',
      columns: [
        { name: 'user1_id', type: 'integer', primaryKey: true, meaning: 'The smaller member number of the two friends.' },
        { name: 'user2_id', type: 'integer', primaryKey: true, meaning: 'The larger member number of the two friends (always greater than user1_id).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Friends 1 and 2 share four friends (3, 4, 5, 6) and friends 3 and 4 share three (1, 2, 7). Members 3 and 5 also share three friends but are not friends themselves, so they are not a strong friendship.',
      rows: {
        friendship: [
          [1, 2], [1, 3], [1, 4], [1, 5], [1, 6],
          [2, 3], [2, 4], [2, 5], [2, 6],
          [3, 4], [3, 7], [4, 7], [5, 7],
        ],
      },
    },
    {
      id: 'every-orientation',
      name: 'Common friends on every side',
      why: 'Friends 20 and 30 share friend 10 (smaller than both), 25 (between them) and 40 (larger than both), so every way a link can be stored is used; friends 50 and 60 share only two.',
      rows: {
        friendship: [
          [20, 30], [10, 20], [10, 30], [20, 25], [25, 30], [20, 40], [30, 40],
          [50, 60], [45, 50], [45, 60], [50, 70], [60, 70],
        ],
      },
    },
    {
      id: 'small-circles',
      name: 'No friendship has three common friends',
      why: 'A triangle and a few loose links give each friendship at most one shared friend, so no friendship is strong and the answer is empty.',
      rows: {
        friendship: [[1, 2], [1, 3], [2, 3], [3, 4], [4, 5]],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user1_id', 'user2_id', 'common_friend'],
      rows: [[1, 2, 4], [3, 4, 3]],
    },
    'every-orientation': {
      columns: ['user1_id', 'user2_id', 'common_friend'],
      rows: [[20, 30, 3]],
    },
    'small-circles': {
      columns: ['user1_id', 'user2_id', 'common_friend'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the two friends of each strong friendship and how many friends they share.',
      why: 'The answer names the friendship as stored, smaller member first, together with its count of common friends.',
      how: 'For the pair (1, 2) the joins find four common friends, 3, 4, 5 and 6, so the row is 1, 2, 4.',
      alternatives: 'least()/greatest() could rebuild the pair order, but taking it straight from f already guarantees user1_id < user2_id.',
      tradeoff: 'Reading the pair from the friendship row itself means only real friendships can ever appear.',
      when: 'Pair reports where each pair must appear once, in a fixed orientation.',
    },
    {
      line: 2,
      what: 'Reads every friendship as a candidate pair, calling it f.',
      why: 'Only two people who are already friends can form a strong friendship, so the candidates are the friendship rows.',
      how: 'The sample has 13 friendships; each is tested, including (3, 4) and (5, 7).',
      alternatives: 'Starting from all pairs of members would also need a check that the pair is a friendship.',
      tradeoff: 'Starting from the edges is both smaller and correct by construction.',
      when: 'Graph questions about existing edges rather than about any two nodes.',
    },
    {
      line: 3,
      what: 'Finds every friendship a that touches the first member of the pair, on either side.',
      why: 'A friendship is stored once, so member 3’s friend 1 sits in user1_id of (1, 3) while friend 7 sits in user2_id of (3, 7).',
      how: 'For pair (3, 4), a matches (1, 3), (2, 3), (3, 4) and (3, 7): all four links of member 3.',
      alternatives: 'A derived table built with UNION ALL that lists every link in both directions makes this a plain equality join.',
      tradeoff: 'IN over two columns avoids the set operation, at the price of a CASE to find the other end.',
      when: 'Edge tables that store each undirected edge only once.',
    },
    {
      line: 4,
      what: 'Finds every friendship b that touches the second member of the pair, on either side.',
      why: 'The second member’s friends are needed so they can be compared with the first member’s friends.',
      how: 'For pair (3, 4), b looks at (1, 4), (2, 4), (3, 4) and (4, 7): all four links of member 4.',
      alternatives: 'The same UNION ALL derived table could be joined a second time for this side.',
      tradeoff: 'The two joins grow with the members’ friend counts, which is fine for social graphs of modest degree.',
      when: 'Whenever two neighbourhoods have to be intersected.',
    },
    {
      line: 5,
      what: 'Works out who is at the other end of link a, the friend of the first member.',
      why: 'If the first member is user1_id of the link, the friend is user2_id, and the other way round.',
      how: 'For member 3 the link (1, 3) gives friend 1 and the link (3, 7) gives friend 7.',
      alternatives: 'a.user1_id + a.user2_id - f.user1_id gives the same other end with arithmetic instead of CASE.',
      tradeoff: 'CASE says plainly what it does; the arithmetic trick is shorter but puzzling to a reader.',
      when: 'Reading the neighbour from an edge stored in either orientation.',
    },
    {
      line: 6,
      what: 'Requires the friend at the other end of b to be that same person, a common friend.',
      why: 'A common friend is someone linked to both members, so both other ends must be one and the same member.',
      how: 'For pair (3, 4), the other ends 1, 2 and 7 appear on both sides; the link (3, 4) itself gives 4 on one side and 3 on the other, so it never matches.',
      alternatives: 'EXISTS on a second friendship row, inside a correlated subquery, could test the same thing per candidate friend.',
      tradeoff: 'The equality inside the join keeps one row per common friend, which COUNT can then count directly.',
      when: 'Counting shared neighbours, mutual followers or common customers.',
    },
    {
      line: 7,
      what: 'Makes one group per candidate friendship.',
      why: 'The number of common friends is counted for each friendship separately.',
      how: 'Pair (1, 2) gathers four rows, one per shared friend, and pair (3, 4) gathers three.',
      alternatives: 'Grouping by the key alone is the same here, but both columns are listed so the trace can draw it.',
      tradeoff: 'Listing both pair columns is explicit and works in every database.',
      when: 'Counting per pair after a join that produces one row per shared item.',
    },
    {
      line: 8,
      what: 'Keeps only friendships with at least three common friends.',
      why: 'That is what makes a friendship strong; three is included.',
      how: 'Pair (1, 2) has 4 and pair (3, 4) has 3, both kept; pair (1, 3) has 2 (members 2 and 4) and is dropped.',
      alternatives: 'Writing the alias, having common_friend >= 3, works in MySQL but not in PostgreSQL.',
      tradeoff: 'Repeating count(*) in HAVING is required in PostgreSQL and costs nothing extra.',
      when: 'Filtering groups by their size.',
    },
    {
      line: 9,
      what: 'Sorts the strong friendships by their two members and ends the statement.',
      why: 'Any order is accepted; sorting by the pair makes the result stable and easy to read.',
      how: 'The sample gives (1, 2, 4) first and then (3, 4, 3).',
      alternatives: 'Ordering by common_friend desc would put the strongest friendships first.',
      tradeoff: 'Pair order is neutral; strength order is better for a ranking screen.',
      when: 'Lists of pairs where the question does not fix the order.',
    },
  ],
  alternatives: [
    {
      name: 'Both directions with UNION ALL',
      sql: `select f.user1_id, f.user2_id, count(*) as common_friend
from friendship f
join (select user1_id as member, user2_id as friend from friendship
      union all
      select user2_id, user1_id from friendship) a on a.member = f.user1_id
join (select user1_id as member, user2_id as friend from friendship
      union all
      select user2_id, user1_id from friendship) b on b.member = f.user2_id and b.friend = a.friend
group by f.user1_id, f.user2_id
having count(*) >= 3
order by f.user1_id, f.user2_id;`,
      verdict: 'equivalent',
      explanation: 'Listing every link in both directions first turns “the other end” into a plain column, so the joins are simple equalities.',
      readability: 'Easier to read once the both-directions list is understood; a CTE would avoid writing it twice.',
      performance: 'Builds the doubled list twice; similar cost on small graphs, and it can use indexes on the list columns.',
      prefer: 'This when the both-directions list is reused; the reference when a single SELECT is wanted.',
    },
    {
      name: 'Only friends stored after both members',
      sql: `select f.user1_id, f.user2_id, count(*) as common_friend
from friendship f
join friendship a on a.user1_id = f.user1_id
join friendship b on b.user1_id = f.user2_id and b.user2_id = a.user2_id
group by f.user1_id, f.user2_id
having count(*) >= 3
order by f.user1_id, f.user2_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'every-orientation'],
      explanation: 'Matching only user1_id sees only common friends with a larger number than both members, so friends 1 and 2 of pair (3, 4), and friends 10 and 25 of pair (20, 30), are missed.',
      readability: 'Looks tidy, which is why the one-sided storage is easy to forget.',
      performance: 'Cheaper, because it is wrong.',
      prefer: 'The reference: every link must be read from both sides.',
    },
  ],
  debugging: [
    {
      name: 'Alias in HAVING, MySQL style',
      sql: `select f.user1_id, f.user2_id, count(*) as common_friend
from friendship f
join friendship a on f.user1_id in (a.user1_id, a.user2_id)
join friendship b on f.user2_id in (b.user1_id, b.user2_id)
  and (case when a.user1_id = f.user1_id then a.user2_id else a.user1_id end)
    = (case when b.user1_id = f.user2_id then b.user2_id else b.user1_id end)
group by f.user1_id, f.user2_id
having common_friend >= 3;`,
      errorPattern: 'column "common_friend" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having common_friend >= 3`.',
      why: 'HAVING is evaluated before SELECT names its outputs, so PostgreSQL does not know the alias there; MySQL allows it.',
      diagnose: 'An error saying a column you named yourself does not exist.',
      fix: 'Repeat the aggregate: `having count(*) >= 3`.',
      prevent: 'In PostgreSQL, use output aliases only in ORDER BY.',
    },
    {
      name: 'More than three instead of at least three',
      sql: `select f.user1_id, f.user2_id, count(*) as common_friend
from friendship f
join friendship a on f.user1_id in (a.user1_id, a.user2_id)
join friendship b on f.user2_id in (b.user1_id, b.user2_id)
  and (case when a.user1_id = f.user1_id then a.user2_id else a.user1_id end)
    = (case when b.user1_id = f.user2_id then b.user2_id else b.user1_id end)
group by f.user1_id, f.user2_id
having count(*) > 3
order by f.user1_id, f.user2_id;`,
      errorPattern: null,
      differsOn: ['sample', 'every-orientation'],
      what: 'No error, but friendships with exactly three common friends disappear.',
      where: '`having count(*) > 3`.',
      why: '“At least three” includes three; > 3 starts at four.',
      diagnose: 'Pair (3, 4) with exactly three common friends is missing.',
      fix: 'Use >= 3.',
      prevent: 'Translate “at least” to >= and “more than” to >, and test the exact boundary.',
    },
  ],
  experiments: [
    {
      name: 'Members 3 and 5 become friends',
      hypothesis: 'They already share friends 1, 2 and 7, so the new friendship is strong at once.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friendship (user1_id, user2_id) values (3, 5)'],
      why: 'Strength depends on common friends, and 3 and 5 had three of them before they were linked; the new link also gives other pairs a new common friend.',
      conclusion: 'Only friendships are reported, but a friendship can be strong from the moment it exists.',
      changesResult: true,
    },
    {
      name: 'Member 7 leaves',
      hypothesis: 'Removing member 7’s links takes pair (3, 4) down to two common friends.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from friendship where user1_id = 7 or user2_id = 7'],
      why: 'Member 7 was one of the three friends that 3 and 4 shared, so only 1 and 2 remain.',
      conclusion: 'A friendship at exactly three common friends is one lost friend away from no longer being strong.',
      changesResult: true,
    },
    {
      name: 'A new link far from the strong pairs',
      hypothesis: 'Linking members 6 and 7 changes no common-friend count of a strong pair enough to matter.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friendship (user1_id, user2_id) values (6, 7)'],
      why: 'Member 6 is a friend of 1 and 2, member 7 of 3, 4 and 5; the new link gives pairs such as (1, 7) a common friend, but none of them reaches three.',
      conclusion: 'Adding links can only raise counts, but a raise that stays below the threshold leaves the answer unchanged.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hiking club’s app wants to suggest group hikes to pairs of friends who share a large circle of mutual friends. A friendship counts as strong when the two members have at least three friends in common.',
    statement: 'Return user1_id, user2_id and common_friend for every friendship in which the two members have at least three common friends. Each friendship appears once with user1_id < user2_id; common_friend is the number of shared friends. Any order is accepted.',
    objective: 'Intersect two members’ friend lists from a table that stores each friendship only once, then count and filter per pair.',
    assumptions: ['Every row has user1_id < user2_id, and a friendship is stored only once.', 'Only pairs that are friends are reported, however many friends two non-friends share.', 'The two members of the pair are never counted as their own common friend.'],
    intuition: 'For a friendship x–y, list x’s friends and y’s friends. Every person on both lists is a common friend; count them and keep pairs with three or more.',
    construction: ['Start from the friendship rows as candidate pairs.', 'Join every link of the first member and every link of the second.', 'Use CASE to find the other end of each link.', 'Keep link pairs that end at the same person.', 'Group by the pair and keep counts of at least 3.'],
    processing: 'FROM friendship f → JOIN links of f.user1_id → JOIN links of f.user2_id meeting at the same friend → GROUP BY pair → HAVING count >= 3 → SELECT → ORDER BY.',
    complexity: 'For each friendship the joins look at d1 × d2 link pairs, where d1 and d2 are the two members’ friend counts: about O(E · d²) for E friendships of typical degree d.',
    mistakes: ['Reading only one side of each stored friendship.', 'Using > 3 and losing pairs with exactly three.', 'Reporting non-friends who share friends.', 'Using the output alias in HAVING.'],
    hints: ['Member 3’s friend 1 is stored as (1, 3): which column holds member 3?', 'How do you find “the other person” on a link?', 'What must be true of the two other ends for them to be a common friend?'],
    edgeCases: ['Common friends with smaller, between and larger numbers than the pair.', 'Exactly three common friends: strong.', 'Non-friends with many common friends: not reported.', 'No strong friendships: empty.'],
    postgresNotes: ['MySQL lets HAVING use a SELECT alias; PostgreSQL does not, so repeat count(*).', 'Both databases accept `x in (a, b)` with column values on the right.'],
    practice: 'List, for each strong friendship, the member numbers of the common friends as an array with array_agg.',
  },
};
