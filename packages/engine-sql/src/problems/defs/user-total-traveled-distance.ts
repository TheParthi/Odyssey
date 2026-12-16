import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id,
       u.name,
       coalesce(sum(r.distance), 0) as "traveled distance"
from users u
left join rides r on r.user_id = u.user_id
group by u.user_id, u.name
order by u.user_id;`;

export const userTotalTraveledDistance: SqlProblemDef = {
  id: 'user-total-traveled-distance',
  title: 'Total distance each rider has travelled',
  catalogueIds: ['lc2837'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN keeps users with no rides',
    'COALESCE turns a NULL sum into 0',
    'GROUP BY the key and the name',
    'quoting an output column that contains a space',
  ],
  tables: [
    {
      name: 'users',
      meaning: 'People registered with a city bike-taxi service.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'User number.' },
        { name: 'name', type: 'varchar(40)', meaning: 'The user’s display name; two users may share a name.' },
      ],
    },
    {
      name: 'rides',
      meaning: 'Completed rides, one row per trip.',
      columns: [
        { name: 'ride_id', type: 'integer', primaryKey: true, meaning: 'Ride number.' },
        { name: 'user_id', type: 'integer', references: 'users.user_id', meaning: 'The user who took the ride.' },
        { name: 'distance', type: 'integer', meaning: 'Length of the trip, in kilometres.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Pooja took three rides (4 + 11 + 7 = 22 km), Imran one (9 km), Leela two (15 + 3 = 18 km) and Sam none, who must still appear with 0.',
      rows: {
        users: [
          [1, 'Pooja'],
          [2, 'Imran'],
          [3, 'Sam'],
          [4, 'Leela'],
        ],
        rides: [
          [101, 1, 4],
          [102, 4, 15],
          [103, 2, 9],
          [104, 1, 11],
          [105, 4, 3],
          [106, 1, 7],
        ],
      },
    },
    {
      id: 'same-names-and-zero',
      name: 'Shared names and zero-length rides',
      why: 'Two different users are called Arun and must be totalled separately; Divya’s only ride is a cancelled 0 km trip, and Zoya has no rides, so both show 0 for different reasons.',
      rows: {
        users: [
          [7, 'Arun'],
          [8, 'Divya'],
          [9, 'Arun'],
          [10, 'Zoya'],
        ],
        rides: [
          [201, 7, 12],
          [202, 9, 5],
          [203, 8, 0],
          [204, 9, 6],
        ],
      },
    },
    {
      id: 'no-users',
      name: 'No users',
      why: 'With nobody registered there is no one to report, so the answer is empty.',
      rows: { users: [], rides: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'name', 'traveled distance'],
      rows: [[1, 'Pooja', 22], [2, 'Imran', 9], [3, 'Sam', 0], [4, 'Leela', 18]],
    },
    'same-names-and-zero': {
      columns: ['user_id', 'name', 'traveled distance'],
      rows: [[7, 'Arun', 12], [8, 'Divya', 0], [9, 'Arun', 11], [10, 'Zoya', 0]],
    },
    'no-users': {
      columns: ['user_id', 'name', 'traveled distance'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each user’s number, one row per user.',
      why: 'Every registered user gets a line, including those who never rode.',
      how: 'user_id comes from users, so Sam (3) appears even though no ride belongs to him.',
      alternatives: 'r.user_id would be NULL for Sam after the LEFT JOIN.',
      tradeoff: 'Take the key from the table that lists every user.',
      when: 'Per-person reports built on an outer join.',
    },
    {
      line: 2,
      what: 'Returns the user’s name beside the number.',
      why: 'The report shows who each user is, not just a number.',
      how: 'Pooja, Imran, Sam and Leela in the sample.',
      alternatives: 'Joining users again after aggregating rides would also bring in the name.',
      tradeoff: 'Grouping by the name as well is the simplest way to keep it in the output.',
      when: 'Showing descriptive columns next to an aggregate.',
    },
    {
      line: 3,
      what: 'Adds up the user’s ride distances, showing 0 when there are none, under the name “traveled distance”.',
      why: 'sum() of no values is NULL, and the question wants 0 for users with no rides.',
      how: 'Pooja: 4 + 11 + 7 = 22. Sam’s single NULL row sums to NULL, which coalesce turns into 0.',
      alternatives: 'sum(coalesce(r.distance, 0)) turns each NULL into 0 before summing, with the same result.',
      tradeoff: 'Wrapping the sum is one call per group rather than one per row, and reads as “no rides means 0”.',
      when: 'Any total that must be 0 rather than NULL for empty groups.',
    },
    {
      line: 4,
      what: 'Reads every registered user, calling the table `u`.',
      why: 'Every user must appear, even with no rides.',
      how: 'Four users in the sample: Pooja, Imran, Sam and Leela, numbered 1 to 4.',
      alternatives: 'Starting from rides would lose Sam, who has no rides.',
      tradeoff: 'Start from the table that defines the rows of the answer.',
      when: 'Reports that must include every member of a population.',
    },
    {
      line: 5,
      what: 'Attaches each user’s rides, keeping users who have none.',
      why: 'An inner join would drop Sam instead of showing him with 0.',
      how: 'Pooja gets three rows, Sam one row whose ride columns are NULL.',
      alternatives: 'A correlated subquery, (select sum(distance) from rides where user_id = u.user_id), avoids the join.',
      tradeoff: 'Join plus GROUP BY totals all users in one pass; the subquery is easier to read for one total.',
      when: 'Totals per parent when some parents have no children.',
    },
    {
      line: 6,
      what: 'Makes one group per user, carrying the name along.',
      why: 'Totals are per user; name is selected outside an aggregate, so it is grouped too.',
      how: 'Pooja’s three joined rows form one group (1, Pooja).',
      alternatives: 'group by u.user_id alone is valid PostgreSQL because user_id is the key, but Odyssey’s trace draws the explicit list.',
      tradeoff: 'Grouping by name alone would be wrong: the two users called Arun would merge.',
      when: 'Whenever a non-aggregated column appears in SELECT.',
    },
    {
      line: 7,
      what: 'Lists users by number and ends the statement.',
      why: 'The question asks for ascending user_id.',
      how: 'Rows come out 1, 2, 3, 4 in the sample.',
      alternatives: 'Ordering by the distance descending would rank the keenest riders first.',
      tradeoff: 'user_id is unique, so the order is fully determined.',
      when: 'Every answer whose row order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery per user',
      sql: `select u.user_id,
       u.name,
       coalesce((select sum(r.distance) from rides r where r.user_id = u.user_id), 0) as "traveled distance"
from users u
order by u.user_id;`,
      verdict: 'equivalent',
      explanation: 'For each user, the subquery totals their rides; with none it returns NULL, which coalesce turns into 0.',
      readability: 'No GROUP BY at all; each row reads on its own.',
      performance: 'One small lookup per user; fine with an index on rides(user_id).',
      prefer: 'This when only one total is needed per user.',
    },
    {
      name: 'Without COALESCE',
      sql: `select u.user_id,
       u.name,
       sum(r.distance) as "traveled distance"
from users u
left join rides r on r.user_id = u.user_id
group by u.user_id, u.name
order by u.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-names-and-zero'],
      explanation: 'Users with no rides get NULL instead of 0: Sam in the sample, Zoya in the second case. Divya still shows 0 because her ride really has 0 km.',
      readability: 'One function shorter.',
      performance: 'The same.',
      prefer: 'The reference: the question wants 0, not an empty cell.',
    },
  ],
  debugging: [
    {
      name: 'Inner join',
      sql: `select u.user_id,
       u.name,
       coalesce(sum(r.distance), 0) as "traveled distance"
from users u
join rides r on r.user_id = u.user_id
group by u.user_id, u.name
order by u.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'same-names-and-zero'],
      what: 'No error, but users with no rides disappear from the report.',
      where: '`join rides` on line 5.',
      why: 'An inner join keeps only users with at least one ride, so coalesce never gets a NULL to fix.',
      diagnose: 'Count the rows: fewer than the number of users.',
      fix: 'Use `left join rides`.',
      prevent: 'When every member of a list must appear, start from that list and LEFT JOIN the rest.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select u.user_id,
       u.name,
       ifnull(sum(r.distance), 0) as "traveled distance"
from users u
left join rides r on r.user_id = u.user_id
group by u.user_id, u.name
order by u.user_id;`,
      errorPattern: 'function ifnull\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(sum(r.distance), 0)`.',
      why: 'IFNULL is a MySQL function; PostgreSQL uses the standard COALESCE.',
      diagnose: 'The message says function ifnull(bigint, integer) does not exist.',
      fix: 'Write `coalesce(sum(r.distance), 0)`.',
      prevent: 'Use COALESCE everywhere: it works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'Sam takes his first ride',
      hypothesis: 'A 6 km ride for Sam changes his total from 0 to 6.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into rides (ride_id, user_id, distance) values (107, 3, 6)'],
      why: 'Sam’s LEFT JOIN row is now a real ride, so sum() returns 6 instead of NULL.',
      conclusion: 'COALESCE only matters while a user has no rides at all.',
      changesResult: true,
    },
    {
      name: 'Group by the key alone',
      hypothesis: 'Dropping u.name from GROUP BY does not change the result, because user_id already determines the name.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.user_id,
       u.name,
       coalesce(sum(r.distance), 0) as "traveled distance"
from users u
left join rides r on r.user_id = u.user_id
group by u.user_id
order by u.user_id;`,
      why: 'PostgreSQL knows user_id is the primary key of users, so name is functionally dependent on it and may be selected.',
      conclusion: 'Grouping by a primary key is enough in PostgreSQL; listing the name too is a clarity choice, not a correctness one.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A city bike-taxi service wants a statement for every registered user showing how far they have travelled, including users who signed up but never rode.',
    statement: 'Return user_id, name and the total distance of all the user’s rides as “traveled distance” for every user; a user with no rides shows 0. Order by user_id ascending.',
    objective: 'Keep every user with a LEFT JOIN, total per user, and replace the NULL total of an empty group with 0.',
    assumptions: [
      'Every ride belongs to a registered user.',
      'Distances are whole kilometres and never negative.',
      'The output column name contains a space, so it is double-quoted.',
    ],
    intuition: 'Attach rides to users without losing anyone, add up each user’s distances, and say 0 where there was nothing to add.',
    construction: [
      'Start from users and LEFT JOIN rides.',
      'Group by user_id and name.',
      'Sum distance and wrap it in coalesce(…, 0).',
      'Name it "traveled distance" and order by user_id.',
    ],
    processing: 'FROM users → LEFT JOIN rides → GROUP BY user_id, name → SUM(distance) → COALESCE in SELECT → ORDER BY user_id.',
    complexity: 'One join and one grouping pass: about O(u + r) with a hash join.',
    mistakes: [
      'An inner join that drops users with no rides.',
      'Leaving out COALESCE, so users with no rides show NULL.',
      'Grouping by name alone, merging two users with the same name.',
    ],
    hints: [
      'What does sum() return for a group whose values are all NULL?',
      'Which join keeps users with no rides?',
      'How do you write a column name with a space in PostgreSQL?',
    ],
    edgeCases: [
      'A user with no rides: 0.',
      'A user whose only ride is 0 km: also 0.',
      'Two users with the same name: separate rows.',
      'No users: empty.',
    ],
    postgresNotes: [
      'MySQL’s IFNULL becomes COALESCE in PostgreSQL.',
      'MySQL lets you write the alias as \'traveled distance\' in single quotes; PostgreSQL needs double quotes for a name with a space.',
    ],
    practice: 'Also return each user’s number of rides, 0 for users who never rode.',
  },
};
