import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.activity
from friends f
group by f.activity
having count(*) > (select count(*) from friends x group by x.activity order by count(*) asc limit 1)
   and count(*) < (select count(*) from friends y group by y.activity order by count(*) desc limit 1);`;

export const activitiesNeitherMostNorLeast: SqlProblemDef = {
  id: 'activities-neither-most-nor-least',
  title: 'Activities that are neither the most nor the least popular',
  catalogueIds: ['lc1355'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY and HAVING on a count', 'a scalar subquery finds the smallest and largest group', 'ties at the top or bottom are all excluded', 'a CTE with MIN/MAX as the alternative'],
  tables: [
    {
      name: 'friends',
      meaning: 'Members of a community centre and the one weekly activity each has signed up for.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'name', type: 'text', meaning: 'The member’s name.' },
        { name: 'activity', type: 'text', meaning: 'The name of the activity the member takes part in; it matches a name in activities.' },
      ],
    },
    {
      name: 'activities',
      meaning: 'The activities the centre runs. Every listed activity has at least one member signed up.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Activity number.' },
        { name: 'name', type: 'text', meaning: 'The activity’s name.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Salsa has 4 members (the most), Pottery and Choir have 1 each (tied for the least), so only Kayaking (3) and Chess (2) are in between.',
      rows: {
        friends: [
          [1, 'Ana', 'Salsa'],
          [2, 'Ben', 'Salsa'],
          [3, 'Chidi', 'Salsa'],
          [4, 'Dana', 'Salsa'],
          [5, 'Emil', 'Pottery'],
          [6, 'Fatou', 'Chess'],
          [7, 'Gus', 'Chess'],
          [8, 'Hana', 'Kayaking'],
          [9, 'Ivo', 'Kayaking'],
          [10, 'Jia', 'Kayaking'],
          [11, 'Kemal', 'Choir'],
        ],
        activities: [
          [1, 'Salsa'],
          [2, 'Pottery'],
          [3, 'Chess'],
          [4, 'Kayaking'],
          [5, 'Choir'],
        ],
      },
    },
    {
      id: 'ties-at-both-ends',
      name: 'Ties at the top and at the bottom',
      why: 'Hiking and Yoga tie for the most (3), Tennis and Darts tie for the least (1); both whole ties are excluded, leaving only Baking (2).',
      rows: {
        friends: [
          [21, 'Lea', 'Hiking'],
          [22, 'Milo', 'Hiking'],
          [23, 'Nia', 'Hiking'],
          [24, 'Omar', 'Yoga'],
          [25, 'Pia', 'Yoga'],
          [26, 'Quin', 'Yoga'],
          [27, 'Rosa', 'Baking'],
          [28, 'Sven', 'Baking'],
          [29, 'Tara', 'Tennis'],
          [30, 'Uma', 'Darts'],
        ],
        activities: [
          [11, 'Hiking'],
          [12, 'Yoga'],
          [13, 'Baking'],
          [14, 'Tennis'],
          [15, 'Darts'],
        ],
      },
    },
    {
      id: 'only-two-sizes',
      name: 'Only two different sizes',
      why: 'Rowing has 2 members and Cycling and Archery have 1 each: every activity is either the most or the least popular, so the answer is empty.',
      rows: {
        friends: [
          [41, 'Vera', 'Rowing'],
          [42, 'Wes', 'Rowing'],
          [43, 'Xia', 'Cycling'],
          [44, 'Yusuf', 'Archery'],
        ],
        activities: [
          [31, 'Rowing'],
          [32, 'Cycling'],
          [33, 'Archery'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['activity'],
      rows: [['Kayaking'], ['Chess']],
    },
    'ties-at-both-ends': {
      columns: ['activity'],
      rows: [['Baking']],
    },
    'only-two-sizes': {
      columns: ['activity'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each activity that survives the HAVING filter.',
      why: 'The answer is a list of activity names and nothing else.',
      how: 'In the sample two names survive: Chess and Kayaking.',
      alternatives: 'Joining activities and returning a.name gives the same names, since every activity has members.',
      tradeoff: 'Reading the name from friends avoids a join that adds nothing here.',
      when: 'When the grouping column is itself the value to report.',
    },
    {
      line: 2,
      what: 'Reads every member and their activity, calling the table `f`.',
      why: 'An activity’s number of participants is the number of members signed up for it.',
      how: 'Eleven members in the sample, spread over five activities.',
      alternatives: 'Starting from activities with a LEFT JOIN would also see activities nobody joined.',
      tradeoff: 'The source guarantees every activity has members, so starting from friends loses nothing.',
      when: 'Counting members per category from the membership table.',
    },
    {
      line: 3,
      what: 'Makes one group per activity, so each group’s size is its participant count.',
      why: 'The comparison with the most and least popular activities is made per activity.',
      how: 'Salsa’s four members form one group of 4; Pottery’s single member a group of 1.',
      alternatives: 'Grouping by activity and name would give one row per member, which is not wanted.',
      tradeoff: 'Group by exactly the column that identifies an output row.',
      when: 'Any per-category count before filtering on it.',
    },
    {
      line: 4,
      what: 'Keeps activities with more participants than the smallest activity.',
      why: 'An activity tied with the least popular one is at the minimum and must be excluded.',
      how: 'The subquery sorts the group sizes 1, 1, 2, 3, 4 ascending and keeps the first: 1. Pottery and Choir (1) fail 1 > 1.',
      alternatives: 'A CTE of counts with (select min(cnt) from counts) states the minimum directly.',
      tradeoff: 'ORDER BY … LIMIT 1 finds the minimum without a derived table, at the cost of a sort.',
      when: 'Comparing a group’s aggregate with the extreme over all groups.',
    },
    {
      line: 5,
      what: 'Also keeps only activities with fewer participants than the largest activity, and ends the statement.',
      why: 'An activity tied with the most popular one is at the maximum and must be excluded too.',
      how: 'The subquery sorts sizes descending and keeps 4; Salsa fails 4 < 4, while Chess (2) and Kayaking (3) pass both tests.',
      alternatives: 'count(*) not in (min, max) is the same test written as an exclusion.',
      tradeoff: 'Strict > and < make ties at either end drop out together, which is what “neither” means.',
      when: 'Selecting the middle of a distribution by excluding both extremes.',
    },
  ],
  alternatives: [
    {
      name: 'CTE with MIN and MAX',
      sql: `with counts as (
  select activity, count(*) as cnt
  from friends
  group by activity
)
select activity
from counts
where cnt > (select min(cnt) from counts)
  and cnt < (select max(cnt) from counts);`,
      verdict: 'equivalent',
      explanation: 'The CTE counts once per activity, and the minimum and maximum are read from those counts.',
      readability: 'Names the counts, so MIN and MAX read naturally.',
      performance: 'Counts once and scans the small result twice.',
      prefer: 'This in everyday code; the reference stays a single SELECT the trace can draw.',
    },
    {
      name: 'Window MIN and MAX over the counts',
      sql: `select activity
from (
  select activity, count(*) as cnt,
         min(count(*)) over () as lo,
         max(count(*)) over () as hi
  from friends
  group by activity
) c
where cnt > lo and cnt < hi;`,
      verdict: 'equivalent',
      explanation: 'Window functions over the grouped rows attach the overall smallest and largest count to every activity.',
      readability: 'Compact once window functions are familiar.',
      performance: 'A single grouping pass.',
      prefer: 'When window functions are in use anyway.',
    },
  ],
  debugging: [
    {
      name: 'Nesting aggregates in HAVING',
      sql: `select activity
from friends
group by activity
having count(*) <> max(count(*)) and count(*) <> min(count(*));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(count(*))` in HAVING.',
      why: 'HAVING works on one group at a time, so it cannot also see the maximum over all groups; nested aggregates are not allowed.',
      diagnose: 'An error saying aggregate function calls cannot be nested.',
      fix: 'Get the overall minimum and maximum from a subquery (or a CTE) instead.',
      prevent: 'An aggregate over groups needs its own query level.',
    },
    {
      name: 'Inclusive comparisons',
      sql: `select f.activity
from friends f
group by f.activity
having count(*) >= (select count(*) from friends x group by x.activity order by count(*) asc limit 1)
   and count(*) <= (select count(*) from friends y group by y.activity order by count(*) desc limit 1);`,
      errorPattern: null,
      differsOn: ['sample', 'ties-at-both-ends', 'only-two-sizes'],
      what: 'No error, but every activity is returned.',
      where: 'The >= and <= in HAVING.',
      why: 'Every count is between the minimum and maximum inclusive, so nothing is filtered out.',
      diagnose: 'The answer lists all activities, including the most popular one.',
      fix: 'Use strict > and <.',
      prevent: 'Read “neither the maximum nor the minimum” as strictly between them.',
    },
  ],
  experiments: [
    {
      name: 'A second member joins Choir',
      hypothesis: 'Choir moves from 1 to 2 members, is no longer tied for the least, and joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into friends (id, name, activity) values (12, 'Lior', 'Choir')"],
      why: 'The minimum is still 1 (Pottery), and Choir’s 2 is now strictly between 1 and 4.',
      conclusion: 'Breaking a tie at an extreme can move an activity into the middle.',
      changesResult: true,
    },
    {
      name: 'Count member ids instead of rows',
      hypothesis: 'count(f.id) gives the same counts as count(*), so nothing changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.activity
from friends f
group by f.activity
having count(f.id) > (select count(x.id) from friends x group by x.activity order by count(x.id) asc limit 1)
   and count(f.id) < (select count(y.id) from friends y group by y.activity order by count(y.id) desc limit 1);`,
      why: 'id is the primary key and never NULL, so counting it equals counting rows.',
      conclusion: 'count(column) and count(*) differ only when the column can be NULL.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A community centre wants to know which of its weekly activities are moderately popular: not the busiest and not the quietest.',
    statement: 'Return the names of activities whose number of participants is neither the maximum nor the minimum over all activities, in a column called activity. Activities tied at the maximum or minimum are all excluded. Any order is accepted.',
    objective: 'Filter groups with HAVING against the smallest and largest group size found by a subquery.',
    assumptions: ['Every activity has at least one participant, so counting from friends sees all of them.', 'Each member takes part in exactly one activity.'],
    intuition: 'Count each activity’s members, find the smallest and largest count, and keep the activities strictly between them.',
    construction: ['Group friends by activity and count.', 'Find the smallest count over all activities.', 'Find the largest count over all activities.', 'Keep groups whose count is strictly greater than the smallest and strictly less than the largest.'],
    processing: 'FROM friends → GROUP BY activity → HAVING (count > smallest count from a subquery AND count < largest) → SELECT activity.',
    complexity: 'Three grouping passes over friends (the outer query and two subqueries): O(n log n) with the sorts.',
    mistakes: ['Nesting MAX(COUNT(*)) in HAVING.', 'Using >= and <=, which keeps everything.', 'Excluding only one of several tied activities at an extreme.'],
    hints: ['What are the group sizes in the sample, sorted?', 'Which sizes are the extremes?', 'How can a query find the smallest group size without a derived table?'],
    edgeCases: ['Ties at the top or bottom: all tied activities are excluded.', 'Only one or two distinct sizes: empty answer.', 'A single activity: it is both maximum and minimum, so empty.'],
    postgresNotes: ['Both MySQL and PostgreSQL reject nested aggregates such as MAX(COUNT(*)).', 'ORDER BY count(*) … LIMIT 1 inside a scalar subquery works the same in MySQL and PostgreSQL.'],
    practice: 'Return the most popular activities instead, keeping every activity tied for first place.',
  },
};
