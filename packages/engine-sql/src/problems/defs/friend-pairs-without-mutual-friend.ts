import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.user_id1, f.user_id2
from friends f
where not exists (
  select 1
  from friends x
  join friends y
    on (case when x.user_id1 = f.user_id1 then x.user_id2 else x.user_id1 end)
     = (case when y.user_id1 = f.user_id2 then y.user_id2 else y.user_id1 end)
  where f.user_id1 in (x.user_id1, x.user_id2)
    and f.user_id2 in (y.user_id1, y.user_id2)
)
order by f.user_id1, f.user_id2;`;

export const friendPairsWithoutMutualFriend: SqlProblemDef = {
  id: 'friend-pairs-without-mutual-friend',
  title: 'Friend pairs with no friend in common',
  catalogueIds: ['lc3058'],
  interpreted: false,
  area: 14,
  concepts: ['anti-join with NOT EXISTS', 'a friendship stored once but read in both directions', 'CASE picks the other end of an edge', 'self-join of one table inside a subquery'],
  tables: [
    {
      name: 'friends',
      meaning: 'Friendships on a neighbourhood book-swap app. Each friendship is mutual but stored only once, in whichever direction it was entered.',
      columns: [
        { name: 'user_id1', type: 'integer', primaryKey: true, meaning: 'One member of the friendship, as it was stored.' },
        { name: 'user_id2', type: 'integer', primaryKey: true, meaning: 'The other member of the friendship.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Members 11, 12, 13 form a triangle and so do 15, 16, 17, so those pairs all share a friend. The pairs 13-14, 17-20 and 18-19 share nobody and are listed.',
      rows: {
        friends: [
          [11, 12],
          [11, 13],
          [12, 13],
          [13, 14],
          [15, 16],
          [15, 17],
          [16, 17],
          [17, 20],
          [18, 19],
        ],
      },
    },
    {
      id: 'reversed-and-square',
      name: 'Rows stored larger id first, and a square',
      why: 'The triangle 41-42-43 is stored in mixed directions and must still count as mutual friends. The square 31-32-33-34 has no triangle, so all four of its pairs are listed exactly as stored.',
      rows: {
        friends: [
          [32, 31],
          [33, 32],
          [34, 33],
          [34, 31],
          [42, 41],
          [41, 43],
          [43, 42],
        ],
      },
    },
    {
      id: 'all-in-triangles',
      name: 'Every pair shares a friend',
      why: 'Two triangles glued along the 52-53 edge: every friendship has at least one common friend, so the correct answer is empty.',
      rows: {
        friends: [
          [51, 52],
          [51, 53],
          [52, 53],
          [52, 54],
          [53, 54],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id1', 'user_id2'],
      rows: [[13, 14], [17, 20], [18, 19]],
    },
    'reversed-and-square': {
      columns: ['user_id1', 'user_id2'],
      rows: [[32, 31], [33, 32], [34, 31], [34, 33]],
    },
    'all-in-triangles': {
      columns: ['user_id1', 'user_id2'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying friendship exactly as it is stored in the table.',
      why: 'The answer lists friend pairs, and the stored row is the pair the question talks about.',
      how: 'In the sample the surviving rows are (13, 14), (17, 20) and (18, 19), copied as they were stored.',
      alternatives: 'least() and greatest() could normalise each pair so the smaller id always comes first.',
      tradeoff: 'Echoing the stored row keeps the answer faithful to the data instead of inventing a new order.',
      when: 'Whenever the answer is a filtered subset of the rows of one table.',
    },
    {
      line: 2,
      what: 'Reads every stored friendship once, calling the table f for the outer query.',
      why: 'Each friendship is one candidate, and the subquery below decides whether it stays or goes.',
      how: 'The sample has nine friendships, so nine candidates are tested one by one against the subquery.',
      alternatives: 'A version starting from a both-directions list would see each friendship twice and need de-duplication.',
      tradeoff: 'Starting from the raw table guarantees each pair appears at most once in the result.',
      when: 'Anti-join problems: start from the rows you might keep, then reject some.',
    },
    {
      line: 3,
      what: 'Keeps the friendship only if the subquery finds no common friend at all.',
      why: 'No mutual friend means no row can be found, which is exactly what NOT EXISTS tests.',
      how: 'For (11, 12) the subquery finds member 13, so the pair is dropped; for (13, 14) it finds nothing.',
      alternatives: 'A LEFT JOIN to the mutual-friend pairs with an IS NULL filter is the join-style anti-join.',
      tradeoff: 'NOT EXISTS stops at the first match and is not upset by NULLs the way NOT IN can be.',
      when: 'Any “has none of these” question: customers with no orders, pairs with no shared friend.',
    },
    {
      line: 4,
      what: 'The subquery returns a constant; only whether any row exists matters here.',
      why: 'EXISTS looks at whether a row is produced, never at the values in that row.',
      how: 'For pair (16, 17) the subquery produces one row of 1, for the shared friend member 15.',
      alternatives: 'select * or select x.user_id1 would work the same; select 1 signals intent clearly.',
      tradeoff: 'A constant makes it obvious to the reader that the column list is irrelevant.',
      when: 'Inside every EXISTS or NOT EXISTS subquery you write.',
    },
    {
      line: 5,
      what: 'Reads friendships again as x, the edges that touch the first member of the pair.',
      why: 'A mutual friend is someone the first member is friends with, so we need the first member’s edges.',
      how: 'For pair (11, 12) the edges touching 11 are (11, 12) and (11, 13).',
      alternatives: 'A pre-built list with both directions of every edge would avoid the CASE expressions.',
      tradeoff: 'Reading the raw table twice keeps the query a single SELECT that the trace can draw.',
      when: 'Graph questions over an edge table stored in one direction only.',
    },
    {
      line: 6,
      what: 'Reads friendships a third time as y, the edges that touch the second member of the pair.',
      why: 'The mutual friend must also be a friend of the second member, so we pair x edges with y edges.',
      how: 'For pair (11, 12) the edges touching 12 are (11, 12) and (12, 13).',
      alternatives: 'A nested EXISTS on y inside a subquery on x expresses the same test without a join.',
      tradeoff: 'The join reads naturally as “an x edge and a y edge that meet at the same person”.',
      when: 'Finding a common neighbour of two nodes in a graph.',
    },
    {
      line: 7,
      what: 'Works out the person at the far end of edge x, seen from the first member of the pair.',
      why: 'Edges are stored in either direction, so the friend can sit in either column of x.',
      how: 'Edge (11, 13) seen from 11 gives 13; edge (32, 31) seen from 31 gives 32.',
      alternatives: 'x.user_id1 + x.user_id2 - f.user_id1 also gives the other end, but hides the intent behind arithmetic.',
      tradeoff: 'CASE is longer than the arithmetic trick but readable at a glance by anyone.',
      when: 'Any undirected edge stored as an ordered pair of columns.',
    },
    {
      line: 8,
      what: 'Requires the far end of edge y, seen from the second member, to be that same person.',
      why: 'When both far ends are the same member, that member is a friend of both people in the pair.',
      how: 'For (11, 12): x (11, 13) ends at 13 and y (12, 13) ends at 13, so 13 is the mutual friend.',
      alternatives: 'Matching x and y on any shared column with OR conditions would test the same meeting point.',
      tradeoff: 'Comparing the two computed far ends makes one equality do the whole job.',
      when: 'Joining two edge lists on a shared endpoint.',
    },
    {
      line: 9,
      what: 'Restricts x to edges that contain the first member of the outer pair, in either column.',
      why: 'Only the first member’s own friendships can lead to a friend of theirs.',
      how: 'For pair (13, 14) the x edges are (11, 13), (12, 13) and (13, 14).',
      alternatives: '(x.user_id1 = f.user_id1 or x.user_id2 = f.user_id1) is the same test written longhand.',
      tradeoff: 'IN with a column list is compact; the OR form is easier for some beginners to read.',
      when: 'Matching a value against either of two columns.',
    },
    {
      line: 10,
      what: 'Restricts y to edges that contain the second member of the outer pair, in either column.',
      why: 'The mutual friend must reach the second member through one of that member’s own edges.',
      how: 'For pair (13, 14) the only y edge is (13, 14), whose far end is 13, which matches no x far end.',
      alternatives: 'Testing only y.user_id1 = f.user_id2 would miss every edge stored the other way round.',
      tradeoff: 'Checking both columns costs nothing extra and survives any storage direction.',
      when: 'Every time an undirected relation is stored once.',
    },
    {
      line: 12,
      what: 'Sorts the result by the first id, then by the second id, and ends the statement.',
      why: 'The question asks for exactly this order, and the pair key makes it fully deterministic.',
      how: 'In the sample (13, 14) comes before (17, 20), which comes before (18, 19).',
      alternatives: 'ORDER BY 1, 2 sorts by column position, which is shorter but brittle when columns change.',
      tradeoff: 'Naming the columns keeps the sort correct if the select list is reordered later.',
      when: 'Whenever a problem fixes the order of its output rows.',
    },
  ],
  alternatives: [
    {
      name: 'Both directions in a CTE with UNION ALL',
      sql: `with both_ways as (
  select user_id1 as a, user_id2 as b from friends
  union all
  select user_id2, user_id1 from friends
)
select f.user_id1, f.user_id2
from friends f
where not exists (
  select 1
  from both_ways p
  join both_ways q on q.b = p.b
  where p.a = f.user_id1 and q.a = f.user_id2
)
order by f.user_id1, f.user_id2;`,
      verdict: 'equivalent',
      explanation: 'Listing every friendship in both directions first means each person’s friends are simply the b values where a is that person, so no CASE is needed.',
      readability: 'Easier to read once the CTE is understood; the mutual-friend test is one plain join.',
      performance: 'Doubles the edge list, then does the same anti-join; tiny difference on small data.',
      prefer: 'This in everyday work; the reference when one drawable SELECT is wanted.',
    },
    {
      name: 'NOT IN over the mutual-friend pairs',
      sql: `select f.user_id1, f.user_id2
from friends f
where (f.user_id1, f.user_id2) not in (
  select x.user_id1, y.user_id1
  from friends x
  join friends y on y.user_id2 = x.user_id2
)
order by f.user_id1, f.user_id2;`,
      verdict: 'differs',
      differsOn: ['sample', 'reversed-and-square', 'all-in-triangles'],
      explanation: 'It only pairs edges in their stored direction, so it misses mutual friends reached through a reversed edge and reports pairs that really do share a friend.',
      readability: 'Short, but the missing reverse direction is easy to overlook.',
      performance: 'Similar cost, but NOT IN also turns dangerous when the subquery can return NULLs.',
      prefer: 'The reference: an undirected friendship must be read both ways.',
    },
  ],
  debugging: [
    {
      name: 'Reading friendships in one direction only',
      sql: `select f.user_id1, f.user_id2
from friends f
where not exists (
  select 1
  from friends x
  join friends y on y.user_id2 = x.user_id2
  where x.user_id1 = f.user_id1 and y.user_id1 = f.user_id2
)
order by f.user_id1, f.user_id2;`,
      errorPattern: null,
      differsOn: ['sample', 'reversed-and-square', 'all-in-triangles'],
      what: 'No error, but pairs that share a friend appear in the result, such as (11, 13) in the sample.',
      where: 'The join and the WHERE only look at the stored direction of each edge.',
      why: 'Member 12 is a friend of 11 through (11, 12) and of 13 through (12, 13); 12 sits in different columns, so the one-way test never sees it.',
      diagnose: 'Check a pair you know is in a triangle by hand; if it is listed, a direction is missing.',
      fix: 'Match each person in either column and compute the other end with CASE, or build both directions first.',
      prevent: 'When a relation is symmetric but stored once, always ask “which column could this person be in?”.',
    },
    {
      name: 'MySQL IF() for the other end',
      sql: `select f.user_id1, f.user_id2
from friends f
where not exists (
  select 1
  from friends x
  join friends y
    on if(x.user_id1 = f.user_id1, x.user_id2, x.user_id1) = if(y.user_id1 = f.user_id2, y.user_id2, y.user_id1)
  where f.user_id1 in (x.user_id1, x.user_id2)
    and f.user_id2 in (y.user_id1, y.user_id2)
)
order by f.user_id1, f.user_id2;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement before running it.',
      where: 'Both if(…) calls in the ON clause.',
      why: 'IF() is a MySQL function; PostgreSQL has no function of that name and uses CASE instead.',
      diagnose: 'The error names the function if with its argument types and says it does not exist.',
      fix: 'Write case when x.user_id1 = f.user_id1 then x.user_id2 else x.user_id1 end.',
      prevent: 'Reach for CASE first; it is standard SQL and works in every database.',
    },
  ],
  experiments: [
    {
      name: 'Member 12 befriends member 14',
      hypothesis: 'A new friendship (12, 14) gives 13 and 14 a common friend, so (13, 14) should drop out.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friends (user_id1, user_id2) values (12, 14)'],
      why: 'Member 12 is now a friend of both 13 and 14, and the new pair (12, 14) itself shares friend 13.',
      conclusion: 'One new edge can remove an old pair from the answer without adding a new one.',
      changesResult: true,
    },
    {
      name: 'Write the IN tests as explicit ORs',
      hypothesis: 'Replacing each IN list with two equalities joined by OR should not change the result.',
      caseId: 'reversed-and-square',
      before: REFERENCE,
      after: `select f.user_id1, f.user_id2
from friends f
where not exists (
  select 1
  from friends x
  join friends y
    on (case when x.user_id1 = f.user_id1 then x.user_id2 else x.user_id1 end)
     = (case when y.user_id1 = f.user_id2 then y.user_id2 else y.user_id1 end)
  where (x.user_id1 = f.user_id1 or x.user_id2 = f.user_id1)
    and (y.user_id1 = f.user_id2 or y.user_id2 = f.user_id2)
)
order by f.user_id1, f.user_id2;`,
      why: 'a IN (b, c) is defined as a = b OR a = c, so the two filters accept exactly the same edges.',
      conclusion: 'IN with a short list is shorthand for ORs; choose whichever reads better.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood book-swap app wants to suggest introductions. Friends who have nobody in common are the pairs most likely to be isolated, so the team wants that list.',
    statement: 'Each row of friends is one mutual friendship, stored once. Return every friendship (user_id1, user_id2), as stored, where the two members have no friend in common, ordered by user_id1 and then user_id2.',
    objective: 'Write an anti-join with NOT EXISTS over a symmetric relation that is stored in only one direction.',
    assumptions: ['A friendship is stored once, in either direction, and never with a member paired with themselves.', 'The output repeats each qualifying row exactly as stored.'],
    intuition: 'Two people share a friend when some third person has an edge to each of them. Look for that third person; if you cannot find one, keep the pair.',
    construction: ['Start from every stored friendship.', 'In a subquery, take the edges touching the first member and the edges touching the second.', 'Compute the far end of each edge with CASE and require them to be equal.', 'Keep the pair only when that subquery finds nothing.', 'Sort by user_id1, user_id2.'],
    processing: 'FROM friends f → for each row, the subquery runs FROM friends x JOIN friends y ON matching far ends → WHERE the edges touch the pair → NOT EXISTS filters f → SELECT → ORDER BY.',
    complexity: 'For each of n friendships the subquery may pair up to the degree of each member: about O(n · d²), tiny for social data of this size.',
    mistakes: ['Reading each edge only in its stored direction, which misses mutual friends.', 'Using NOT IN with a subquery that might contain NULLs.', 'Normalising the output order and so changing the stored pair.'],
    hints: ['Who has to exist for two people to share a friend?', 'If the friendship (32, 31) is stored, in which column is 31?', 'NOT EXISTS keeps a row when its subquery returns nothing.'],
    edgeCases: ['Friendships stored with the larger id first.', 'A square of four friends: no triangles, so every pair is listed.', 'Every pair inside a triangle: empty result.'],
    postgresNotes: ['MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE WHEN cond THEN a ELSE b END.', 'Both databases accept row comparisons such as (a, b) NOT IN (subquery), but NOT EXISTS avoids the NULL trap in both.'],
    practice: 'Change the query to list the pairs that share at least two common friends, with that number of shared friends.',
  },
};
