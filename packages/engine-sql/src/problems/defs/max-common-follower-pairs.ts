import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.user_id as user1_id, b.user_id as user2_id
from relations a
join relations b on b.follower_id = a.follower_id and b.user_id > a.user_id
group by a.user_id, b.user_id
having count(*) = (select count(*) from relations a2
                   join relations b2 on b2.follower_id = a2.follower_id and b2.user_id > a2.user_id
                   group by a2.user_id, b2.user_id
                   order by count(*) desc
                   limit 1)
order by a.user_id, b.user_id;`;

export const maxCommonFollowerPairs: SqlProblemDef = {
  id: 'max-common-follower-pairs',
  title: 'Pairs of creators sharing the most followers',
  catalogueIds: ['lc1951'],
  interpreted: false,
  area: 11,
  concepts: ['self-join on a shared follower', 'b.user_id > a.user_id for one row per pair', 'comparing a group count with the maximum count', 'keeping every tied pair'],
  tables: [
    {
      name: 'relations',
      meaning: 'Who follows whom on a recipe-sharing site: each row says one account follows one creator.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The creator being followed.' },
        { name: 'follower_id', type: 'integer', primaryKey: true, meaning: 'The account that follows that creator.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Creators 1 and 2 share three followers (101, 102, 103), more than any other pair: (1, 3) and (2, 3) share two, and the pairs with creator 4 share one.',
      rows: {
        relations: [
          [1, 101], [1, 102], [1, 103],
          [2, 101], [2, 102], [2, 103],
          [3, 101], [3, 102], [3, 104],
          [4, 103], [4, 104],
          [5, 105],
        ],
      },
    },
    {
      id: 'tied-maximum',
      name: 'Two pairs tie for the top',
      why: 'Creators 10 and 11 share two followers and so do creators 12 and 13; both pairs must be returned, while pairs with creator 14 share only one.',
      rows: {
        relations: [
          [10, 201], [10, 202],
          [11, 201], [11, 202],
          [12, 203], [12, 204],
          [13, 203], [13, 204],
          [14, 201],
        ],
      },
    },
    {
      id: 'no-shared-followers',
      name: 'No follower follows two creators',
      why: 'Each follower follows exactly one creator, so no pair has a common follower at all and the answer is empty.',
      rows: {
        relations: [[21, 301], [21, 302], [22, 303], [23, 304]],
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
    'tied-maximum': {
      columns: ['user1_id', 'user2_id'],
      rows: [[10, 11], [12, 13]],
    },
    'no-shared-followers': {
      columns: ['user1_id', 'user2_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the two creators of each pair, smaller number first, as user1_id and user2_id.',
      why: 'The answer lists pairs, and each pair must appear once with the smaller id first.',
      how: 'In the sample the only pair returned is creator 1 as user1_id and creator 2 as user2_id.',
      alternatives: 'least()/greatest() can order two ids, but the join already makes a.user_id the smaller one.',
      tradeoff: 'Building the order into the join avoids both duplicates and extra functions.',
      when: 'Reporting unordered pairs in a fixed orientation.',
    },
    {
      line: 2,
      what: 'Reads every follow, calling this copy a for the first creator of a pair.',
      why: 'Common followers are found by putting two follows of the same follower side by side.',
      how: 'The sample has 12 follows; follower 101 appears for creators 1, 2 and 3.',
      alternatives: 'Grouping followers into arrays per creator and intersecting arrays is possible but much harder to read.',
      tradeoff: 'A self-join keeps one row per shared follower, which COUNT turns into the answer directly.',
      when: 'Counting what two members of the same table have in common.',
    },
    {
      line: 3,
      what: 'Pairs each follow with another follow by the same follower of a creator with a larger number.',
      why: 'The same follower behind two creators is one common follower of that pair; > keeps each pair once and never pairs a creator with itself.',
      how: 'Follower 101 follows 1, 2 and 3, giving the rows (1, 2), (1, 3) and (2, 3); 104 follows 3 and 4, giving (3, 4).',
      alternatives: 'b.user_id <> a.user_id would also exclude self-pairs but produce (2, 1) next to (1, 2).',
      tradeoff: 'A follower of k creators produces k·(k−1)/2 rows, which is small unless one account follows everyone.',
      when: 'Self-joins that build unordered pairs.',
    },
    {
      line: 4,
      what: 'Makes one group per pair of creators.',
      why: 'Common followers are counted per pair.',
      how: 'Pair (1, 2) collects three rows, from followers 101, 102 and 103.',
      alternatives: 'A window function could count per pair as well, but GROUP BY is the natural way to collapse the rows.',
      tradeoff: 'Grouping first means the maximum can then be compared group by group.',
      when: 'Per-pair counts after a pairing join.',
    },
    {
      line: 5,
      what: 'Keeps only pairs whose count equals the largest count of any pair.',
      why: 'The answer is every pair with the maximum number of common followers, ties included.',
      how: 'Pair (1, 2) has 3, which equals the maximum 3; pairs (1, 3) and (2, 3) have 2 and are dropped.',
      alternatives: 'RANK() over the counts in descending order, keeping rank 1, is the window version of the same test.',
      tradeoff: 'The scalar subquery repeats the pairing; RANK reads the pairs once but needs a derived table.',
      when: 'Keeping every group tied for the top value.',
    },
    {
      line: 6,
      what: 'Builds the same pairs again inside the subquery, with new names a2 and b2.',
      why: 'The maximum count is computed over all pairs, independently of the pair the outer query is looking at.',
      how: 'The subquery sees exactly the same rows: (1, 2) three times, (1, 3) and (2, 3) twice, and so on.',
      alternatives: 'A CTE could build the pair counts once and be read twice, but that is no longer a single SELECT.',
      tradeoff: 'Writing the pairing twice is repetitive but keeps the statement drawable.',
      when: 'Comparing groups with a statistic over all groups.',
    },
    {
      line: 7,
      what: 'Counts common followers for every pair in the subquery.',
      why: 'Each group of the subquery becomes one count, and the largest is wanted.',
      how: 'The sample gives counts 3 for (1, 2), 2 for (1, 3) and (2, 3), and 1 for (1, 4), (2, 4) and (3, 4).',
      alternatives: 'max(count(*)) cannot be written in one step, because aggregates do not nest in PostgreSQL.',
      tradeoff: 'Sorting the group counts and taking the first is the simplest legal way to get their maximum.',
      when: 'Finding the largest group size.',
    },
    {
      line: 8,
      what: 'Puts the largest count first.',
      why: 'With the largest count on top, LIMIT 1 can pick it.',
      how: 'The counts 3, 2, 2, 1, 1, 1 are sorted so that 3 comes first.',
      alternatives: 'select max(c) from a derived table of counts would give the same number.',
      tradeoff: 'ORDER BY … LIMIT 1 avoids a derived table, which keeps the trace drawable.',
      when: 'Picking the top value of a grouped result.',
    },
    {
      line: 9,
      what: 'Keeps only that largest count as the subquery’s single value.',
      why: 'The HAVING comparison needs exactly one number; if no pair exists the subquery returns nothing, which compares as NULL.',
      how: 'The sample subquery returns 3; in the no-shared-followers case it returns no row, so nothing is kept.',
      alternatives: 'FETCH FIRST 1 ROW ONLY is the standard spelling of LIMIT 1 and behaves the same.',
      tradeoff: 'Only the count is needed, so a tie at the top does not matter inside the subquery.',
      when: 'Scalar subqueries that pick one top value.',
    },
    {
      line: 10,
      what: 'Sorts the returned pairs and ends the statement.',
      why: 'Any order is accepted; sorting by the two ids gives a stable, readable list.',
      how: 'In the tied case the pairs come out as (10, 11) and then (12, 13).',
      alternatives: 'Leaving ORDER BY out is allowed because the rows are compared as a set.',
      tradeoff: 'The sort costs nothing on a handful of pairs.',
      when: 'Lists of pairs where the question does not fix the order.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over the pair counts',
      sql: `select user1_id, user2_id
from (
  select a.user_id as user1_id, b.user_id as user2_id,
         rank() over (order by count(*) desc) as rnk
  from relations a
  join relations b on b.follower_id = a.follower_id and b.user_id > a.user_id
  group by a.user_id, b.user_id
) t
where rnk = 1
order by user1_id, user2_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every pair with the top count rank 1, so all tied pairs are kept; the window runs after GROUP BY, over the pair counts.',
      readability: 'States “the top-ranked pairs” directly, once the window-over-aggregate idea is understood.',
      performance: 'Builds the pairs once instead of twice.',
      prefer: 'RANK on large data; the subquery when window functions are not yet in reach.',
    },
    {
      name: 'Only the single top pair',
      sql: `select a.user_id as user1_id, b.user_id as user2_id
from relations a
join relations b on b.follower_id = a.follower_id and b.user_id > a.user_id
group by a.user_id, b.user_id
order by count(*) desc, a.user_id, b.user_id
limit 1;`,
      verdict: 'differs',
      differsOn: ['tied-maximum'],
      explanation: 'LIMIT 1 keeps one pair even when two pairs share the maximum, so pair (12, 13) is lost.',
      readability: 'Shorter and tempting, but it answers a different question.',
      performance: 'One pass and a sort.',
      prefer: 'The reference: ties must all be returned.',
    },
  ],
  debugging: [
    {
      name: 'Nesting MAX around COUNT',
      sql: `select a.user_id as user1_id, b.user_id as user2_id
from relations a
join relations b on b.follower_id = a.follower_id and b.user_id > a.user_id
group by a.user_id, b.user_id
having count(*) = max(count(*));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(count(*))` in HAVING.',
      why: 'An aggregate cannot take another aggregate as its argument; the maximum over groups needs its own query level.',
      diagnose: 'The error names nested aggregate calls.',
      fix: 'Compute the maximum in a subquery (or with a window function over the grouped rows).',
      prevent: 'When you need “the biggest group”, think in two steps: count per group, then compare across groups.',
    },
    {
      name: 'Pairs in both orders',
      sql: `select a.user_id as user1_id, b.user_id as user2_id
from relations a
join relations b on b.follower_id = a.follower_id and b.user_id <> a.user_id
group by a.user_id, b.user_id
having count(*) = (select count(*) from relations a2
                   join relations b2 on b2.follower_id = a2.follower_id and b2.user_id <> a2.user_id
                   group by a2.user_id, b2.user_id
                   order by count(*) desc
                   limit 1)
order by a.user_id, b.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-maximum'],
      what: 'No error, but every pair appears twice, once as (1, 2) and once as (2, 1).',
      where: '`b.user_id <> a.user_id` in the join.',
      why: '<> only removes a creator paired with itself; both orders of every real pair remain.',
      diagnose: 'Rows where user1_id is larger than user2_id.',
      fix: 'Use `b.user_id > a.user_id`.',
      prevent: 'For unordered pairs, always use < or >, never <>.',
    },
  ],
  experiments: [
    {
      name: 'Creator 3 gains follower 103',
      hypothesis: 'Pairs (1, 3) and (2, 3) rise to three common followers and tie with (1, 2).',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into relations (user_id, follower_id) values (3, 103)'],
      why: '103 already follows creators 1 and 2, so it becomes a third common follower for both pairs with creator 3.',
      conclusion: 'The comparison with the maximum keeps every tied pair without any change to the query.',
      changesResult: true,
    },
    {
      name: 'A new follower of only creator 5',
      hypothesis: 'A follower who follows one creator adds no common follower, so the answer stays the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into relations (user_id, follower_id) values (5, 106)'],
      why: 'Follower 106 has no second creator to pair with, so the self-join produces no new row.',
      conclusion: 'Only followers of two or more creators influence the answer.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A recipe-sharing site wants to suggest collaborations between creators whose audiences overlap the most. It looks for the pairs of creators who share the largest number of followers.',
    statement: 'Return user1_id and user2_id for every pair of users (user1_id < user2_id) whose number of common followers equals the largest number of common followers of any pair. A common follower follows both users. Any order is accepted.',
    objective: 'Count common followers per pair with a self-join and keep every pair whose count equals the maximum, ties included.',
    assumptions: ['A pair is reported once, smaller id first.', 'Pairs with no common follower do not exist for this question.', 'If no pair shares a follower, the answer is empty.'],
    intuition: 'Every follower who follows two creators is one shared follower of that pair. Count those per pair, find the highest count, and keep the pairs that reach it.',
    construction: ['Self-join relations on follower_id with b.user_id > a.user_id.', 'Group by the pair and count.', 'Compute the highest pair count in a subquery.', 'Keep the pairs whose count equals it.'],
    processing: 'FROM relations a → JOIN b on same follower, larger creator → GROUP BY pair → HAVING count = (subquery: same pairing, top count) → SELECT → ORDER BY.',
    complexity: 'The self-join produces Σ k·(k−1)/2 rows for followers of k creators; it is built twice, once in the subquery.',
    mistakes: ['LIMIT 1 instead of comparing with the maximum, losing ties.', 'Using <> and getting both orders of each pair.', 'Nesting max(count(*)).'],
    hints: ['What does one row of the self-join stand for?', 'How do you keep only one orientation of a pair?', 'How do you get the largest of several group counts?'],
    edgeCases: ['Two pairs tied for the maximum.', 'A follower of a single creator.', 'No follower follows two creators: empty.'],
    postgresNotes: ['Neither PostgreSQL nor MySQL allows max(count(*)); both need a subquery or a window.', 'RANK() is available in PostgreSQL and in MySQL 8; older MySQL needs the subquery form.'],
    practice: 'Also return the number of common followers of each top pair, as a third column.',
  },
};
