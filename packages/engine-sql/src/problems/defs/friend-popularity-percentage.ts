import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with f as (
  select user1, user2 from friends
  union
  select user2, user1 from friends
)
select f.user1,
       round(100.0 * count(*) / (select count(distinct user1) from f), 2) as percentage_popularity
from f
group by f.user1
order by f.user1;`;

export const friendPopularityPercentage: SqlProblemDef = {
  id: 'friend-popularity-percentage',
  title: 'Popularity as a percentage of all users',
  catalogueIds: ['lc2720'],
  interpreted: false,
  area: 14,
  concepts: ['UNION to treat a pair in both directions', 'counting friends per user', 'a scalar subquery for the total', 'decimal division and ROUND'],
  tables: [
    {
      name: 'friends',
      meaning: 'Friendships on a running club’s app; a row links two members, and friendship works both ways.',
      columns: [
        { name: 'user1', type: 'integer', primaryKey: true, meaning: 'One member of the friendship.' },
        { name: 'user2', type: 'integer', primaryKey: true, meaning: 'The other member of the friendship.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seven members appear; member 101 has three friends (42.86), and members 105 and 107 appear only in the user2 column but must still be listed.',
      rows: {
        friends: [
          [101, 102],
          [101, 103],
          [104, 101],
          [102, 105],
          [103, 106],
          [106, 107],
        ],
      },
    },
    {
      id: 'both-directions-stored',
      name: 'A friendship stored both ways',
      why: 'Members 10 and 20 are recorded as (10, 20) and (20, 10); that is still one friendship, so 20 has one friend, and thirds such as 33.33 and 66.67 test the rounding.',
      rows: {
        friends: [
          [10, 20],
          [20, 10],
          [30, 10],
        ],
      },
    },
    {
      id: 'no-friendships',
      name: 'No friendships yet',
      why: 'With no friendship rows no member appears on the platform, so there is nobody to report and the answer is empty.',
      rows: { friends: [] },
    },
  ],
  orderMatters: true,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user1', 'percentage_popularity'],
      rows: [[101, '42.86'], [102, '28.57'], [103, '28.57'], [104, '14.29'], [105, '14.29'], [106, '28.57'], [107, '14.29']],
    },
    'both-directions-stored': {
      columns: ['user1', 'percentage_popularity'],
      rows: [[10, '66.67'], [20, '33.33'], [30, '33.33']],
    },
    'no-friendships': {
      columns: ['user1', 'percentage_popularity'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step f that will hold every friendship seen from both sides.',
      why: 'A friendship (a, b) makes a a friend of b and b a friend of a, but the table stores it once.',
      how: 'The sample row (104, 101) must count as a friend for 101 and for 104.',
      alternatives: 'A subquery in FROM could hold the same rows without a name.',
      tradeoff: 'Naming the step lets the main query and the total both read it.',
      when: 'Undirected relationships stored as one directed row.',
    },
    {
      line: 2,
      what: 'Takes each friendship as stored, user1 first.',
      why: 'This gives every member listed in user1 their friend in user2.',
      how: 'The sample gives rows such as (101, 102) and (104, 101).',
      alternatives: 'select * would work but hides which columns the union lines up.',
      tradeoff: 'Naming both columns makes the swap in the next part obvious.',
      when: 'The first half of a “both directions” union.',
    },
    {
      line: 3,
      what: 'Combines the two halves and removes duplicate rows.',
      why: 'A friendship stored both ways would otherwise appear twice and count twice.',
      how: 'In the both-directions case (10, 20) and the swapped (20, 10) collapse into one row each way.',
      alternatives: 'UNION ALL keeps duplicates and double-counts friendships stored in both directions.',
      tradeoff: 'UNION costs a de-duplication step but protects the counts.',
      when: 'Merging two sources whose rows may overlap.',
    },
    {
      line: 4,
      what: 'Takes each friendship again with the columns swapped.',
      why: 'Members who only appear in user2 need rows where they are user1.',
      how: 'Member 105 appears only as user2 of (102, 105); the swap gives (105, 102).',
      alternatives: 'Counting user1 and user2 separately and adding would need a second grouping.',
      tradeoff: 'Swapping once lets one GROUP BY count everybody.',
      when: 'Turning directed rows into an undirected relation.',
    },
    {
      line: 6,
      what: 'Returns each member’s id under the source’s column name user1.',
      why: 'Every member of the platform gets one row with their popularity.',
      how: 'The sample lists members 101 to 107.',
      alternatives: 'Renaming it user_id would read better but differs from the expected column name.',
      tradeoff: 'Keeping the source’s name matches the expected output exactly.',
      when: 'One row per entity in a graph.',
    },
    {
      line: 7,
      what: 'Divides the member’s friend count by the number of members, times 100, rounded to two decimals.',
      why: 'Popularity is the share of all platform members who are this member’s friends.',
      how: 'Member 101 has 3 friends among 7 members: 100.0 × 3 / 7 = 42.857…, shown as 42.86.',
      alternatives: 'count(*) over () style totals need a window; the scalar subquery keeps it a plain aggregate.',
      tradeoff: '100.0 forces decimal division; plain 100 would truncate 42.857 to 42.',
      when: 'Percentages of a population total.',
    },
    {
      line: 8,
      what: 'Reads the both-directions friendship rows from f.',
      why: 'Each row of f is one friend of the member in user1.',
      how: 'The sample’s six friendships become twelve rows in f.',
      alternatives: 'Reading friends directly would miss members who only appear in user2.',
      tradeoff: 'The doubled set is small and makes counting straightforward.',
      when: 'Aggregating over a prepared relation.',
    },
    {
      line: 9,
      what: 'Makes one group per member.',
      why: 'The friend count is per member, so their rows must be counted together.',
      how: 'Member 103’s rows (103, 101) and (103, 106) form one group with count 2.',
      alternatives: 'Grouping by user1 and user2 would leave a count of 1 on every row.',
      tradeoff: 'Grouping by user1 only is what turns friend rows into a count.',
      when: 'Degree of each node in a graph.',
    },
    {
      line: 10,
      what: 'Lists members by id and ends the statement.',
      why: 'The question orders the output by user1 ascending.',
      how: 'The sample prints 101, 102, … 107 in that order.',
      alternatives: 'order by 1 gives the same order by position.',
      tradeoff: 'user1 is unique per group, so the order is complete.',
      when: 'Per-entity reports read in id order.',
    },
  ],
  alternatives: [
    {
      name: 'Window total, as in many published answers',
      sql: `with f as (
  select user1, user2 from friends
  union
  select user2, user1 from friends
)
select distinct user1,
       round(100.0 * count(*) over (partition by user1) / (select count(distinct user1) from f), 2) as percentage_popularity
from f
order by user1;`,
      verdict: 'equivalent',
      explanation: 'The windowed count gives each row its member’s friend count, and DISTINCT collapses the repeated rows to one per member.',
      readability: 'Mixes a window and DISTINCT where a GROUP BY says the same thing more directly.',
      performance: 'Computes the count on every row and then removes duplicates, slightly more work.',
      prefer: 'The GROUP BY reference; the window form is common in solutions but adds nothing here.',
    },
    {
      name: 'UNION ALL',
      sql: `with f as (
  select user1, user2 from friends
  union all
  select user2, user1 from friends
)
select f.user1,
       round(100.0 * count(*) / (select count(distinct user1) from f), 2) as percentage_popularity
from f
group by f.user1
order by f.user1;`,
      verdict: 'differs',
      differsOn: ['both-directions-stored'],
      explanation: 'When a friendship is stored both ways, UNION ALL keeps both copies of each direction, so members 10 and 20 count each other twice.',
      readability: 'Identical apart from one word, which is why the mistake is easy to miss.',
      performance: 'Skips de-duplication, so it is a little faster.',
      prefer: 'The reference unless the data guarantees each friendship is stored once.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `with f as (
  select user1, user2 from friends
  union
  select user2, user1 from friends
)
select f.user1,
       round(100 * count(*) / (select count(distinct user1) from f), 2) as percentage_popularity
from f
group by f.user1
order by f.user1;`,
      errorPattern: null,
      differsOn: ['sample', 'both-directions-stored'],
      what: 'No error, but 42.86 becomes 42.00 and 33.33 becomes 33.00.',
      where: '100 * count(*) divided by an integer count.',
      why: 'Both sides are bigint, and PostgreSQL integer division discards the fraction before ROUND sees it.',
      diagnose: 'Every percentage ends in .00.',
      fix: 'Write 100.0, or cast count(*) to numeric.',
      prevent: 'Make one side numeric whenever you divide counts.',
    },
    {
      name: 'Counting distinct users with a window',
      sql: `with f as (
  select user1, user2 from friends
  union
  select user2, user1 from friends
)
select distinct user1,
       round(100.0 * count(*) over (partition by user1) / count(distinct user1) over (), 2) as percentage_popularity
from f
order by user1;`,
      errorPattern: 'DISTINCT is not implemented for window functions',
      what: 'PostgreSQL refuses the statement.',
      where: 'count(distinct user1) over ().',
      why: 'PostgreSQL does not support DISTINCT inside a windowed aggregate.',
      diagnose: 'The error says DISTINCT is not implemented for window functions.',
      fix: 'Compute the total with a scalar subquery: (select count(distinct user1) from f).',
      prevent: 'Use a subquery or a separate step for distinct totals.',
    },
    {
      name: 'Only one direction',
      sql: `select user1,
       round(100.0 * count(*) / (select count(distinct user1) from friends), 2) as percentage_popularity
from friends
group by user1
order by user1;`,
      errorPattern: null,
      differsOn: ['sample', 'both-directions-stored'],
      what: 'No error, but members who appear only in user2 are missing and the totals are wrong.',
      where: 'Reading friends directly without adding the swapped rows.',
      why: 'Each friendship is counted for one member only, and the population counts only the user1 column.',
      diagnose: 'Members such as 105 and 107 are absent from the output.',
      fix: 'Union the table with its swapped copy before counting.',
      prevent: 'For two-way relationships, always ask whether each row should count for both sides.',
    },
  ],
  experiments: [
    {
      name: 'A new member joins with one friend',
      hypothesis: 'Adding member 108 as a friend of 107 raises the population to 8, lowering everyone else’s percentage.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friends (user1, user2) values (107, 108)'],
      changesResult: true,
      why: 'The total becomes 8, so member 101 drops from 3/7 to 3/8 = 37.50, while 107 gains a friend.',
      conclusion: 'Every percentage depends on the total, so one new member changes the whole output.',
    },
    {
      name: 'Storing an existing friendship the other way round',
      hypothesis: 'Adding (102, 101) changes nothing, because UNION already treats (101, 102) both ways.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into friends (user1, user2) values (102, 101)'],
      changesResult: false,
      why: 'Both (102, 101) and its swap are already in f, and UNION removes the duplicates.',
      conclusion: 'UNION makes the result independent of which direction a friendship was stored in.',
    },
  ],
  teaching: {
    scenario: 'A running club’s app wants to show each member how popular they are: the share of all members who are their friends.',
    statement: 'For every member who appears in friends, return user1 (the member) and percentage_popularity: their number of friends divided by the number of members on the platform, times 100, rounded to two decimals. Friendship works both ways. Order by user1 ascending.',
    objective: 'Turn one-way rows into a two-way relation with UNION, count per member, and divide by a total from a scalar subquery using decimal division.',
    assumptions: ['A row (a, b) makes a and b friends of each other.', 'The members on the platform are exactly the ids that appear in either column.', 'A friendship stored in both directions is one friendship.'],
    intuition: 'Write every friendship twice, once from each side, then each member’s number of rows is their number of friends, and the number of different members is the population.',
    construction: ['Union friends with its swapped copy.', 'Group by user1 and count the rows: the friend count.', 'Count the distinct members in the union: the population.', 'Divide with 100.0, round to two decimals, and order by user1.'],
    processing: 'CTE f (friends UNION swapped friends) → FROM f → GROUP BY user1 → COUNT(*) per member and the scalar total → 100.0 × count / total → ROUND → ORDER BY user1.',
    complexity: 'The union de-duplicates 2n rows and the grouping is one pass: about O(n log n) for n friendships.',
    mistakes: ['Counting only one direction, which loses members who appear only in user2.', 'UNION ALL, which double-counts friendships stored both ways.', 'Integer division that truncates the percentage.'],
    hints: ['How can member 105, who only appears as user2, get a row of their own?', 'What is 100 * 3 / 7 with integers, and with 100.0?'],
    edgeCases: ['A friendship stored in both directions.', 'A member who appears only in user2.', 'Repeating fractions such as 1/3 and 3/7.', 'No friendships: empty.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument: cast double precision (or an average of floats) to numeric first.', 'PostgreSQL integer / integer truncates (5 / 2 = 2); MySQL returns a decimal. Multiply by 100.0 or cast before dividing.', 'PostgreSQL does not allow COUNT(DISTINCT …) OVER (); use a scalar subquery for a distinct total.'],
    practice: 'Also return each member’s number of friends next to the percentage.',
  },
};
