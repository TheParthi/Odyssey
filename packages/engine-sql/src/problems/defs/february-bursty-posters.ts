import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.user_id,
       max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) as max_7day_posts,
       round(count(*)::numeric / 4, 4) as avg_weekly_posts
from posts p
where p.post_date between '2024-02-01' and '2024-02-28'
group by p.user_id
having max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) >= count(*)::numeric / 2
order by p.user_id;`;

export const februaryBurstyPosters: SqlProblemDef = {
  id: 'february-bursty-posters',
  title: 'Users with a bursty week in February 2024',
  catalogueIds: ['lc3089'],
  interpreted: false,
  area: 14,
  concepts: ['a correlated COUNT as a sliding 7-day window', 'MAX over per-row subquery results', 'date + integer gives a date', 'integer vs numeric division', 'HAVING compares two aggregates'],
  tables: [
    {
      name: 'posts',
      meaning: 'Posts on a neighbourhood notice board app. Several posts by one user on the same day are allowed.',
      columns: [
        { name: 'post_id', type: 'integer', primaryKey: true, meaning: 'Post number.' },
        { name: 'user_id', type: 'integer', meaning: 'The user who posted.' },
        { name: 'post_date', type: 'date', meaning: 'Day the post was published.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 101 posts 4 times in 4 days out of 5 February posts (average 1.25 a week), so 4 ≥ 2.5 and they are bursty. User 103’s single post also counts (1 ≥ 0.5). Users 102 and 104 post too evenly.',
      rows: {
        posts: [
          [1, 101, '2024-02-03'],
          [2, 101, '2024-02-04'],
          [3, 101, '2024-02-05'],
          [4, 101, '2024-02-06'],
          [5, 101, '2024-02-20'],
          [6, 102, '2024-02-02'],
          [7, 102, '2024-02-09'],
          [8, 102, '2024-02-16'],
          [9, 102, '2024-02-23'],
          [10, 103, '2024-02-14'],
          [11, 104, '2024-02-01'],
          [12, 104, '2024-02-07'],
          [13, 104, '2024-02-15'],
          [14, 104, '2024-02-22'],
          [15, 104, '2024-02-28'],
        ],
      },
    },
    {
      id: 'boundaries-and-equality',
      name: 'Exactly twice, and posts outside 1–28 February',
      why: 'User 201 reaches exactly twice their average (4 against 2), which counts. User 202’s posts on 31 January, 29 February and in March are ignored, leaving 2 in February. User 203’s January burst does not count. User 204 posts 4 times on one day.',
      rows: {
        posts: [
          [21, 201, '2024-02-01'],
          [22, 201, '2024-02-02'],
          [23, 201, '2024-02-03'],
          [24, 201, '2024-02-04'],
          [25, 201, '2024-02-12'],
          [26, 201, '2024-02-18'],
          [27, 201, '2024-02-24'],
          [28, 201, '2024-02-27'],
          [29, 202, '2024-01-31'],
          [30, 202, '2024-02-27'],
          [31, 202, '2024-02-28'],
          [32, 202, '2024-02-29'],
          [33, 202, '2024-03-01'],
          [34, 202, '2024-03-02'],
          [35, 203, '2024-01-25'],
          [36, 203, '2024-01-26'],
          [37, 203, '2024-01-27'],
          [38, 203, '2024-01-28'],
          [39, 203, '2024-01-29'],
          [40, 203, '2024-02-05'],
          [41, 203, '2024-02-12'],
          [42, 203, '2024-02-19'],
          [43, 203, '2024-02-26'],
          [44, 204, '2024-02-10'],
          [45, 204, '2024-02-10'],
          [46, 204, '2024-02-10'],
          [47, 204, '2024-02-10'],
        ],
      },
    },
    {
      id: 'steady-posters',
      name: 'Nobody bursts',
      why: 'User 301 posts once a week and user 303 twice a week, evenly spread; user 302 only posts in January and March. No user doubles their weekly average, so the correct answer is empty.',
      rows: {
        posts: [
          [51, 301, '2024-02-03'],
          [52, 301, '2024-02-10'],
          [53, 301, '2024-02-17'],
          [54, 301, '2024-02-24'],
          [55, 302, '2024-01-20'],
          [56, 302, '2024-03-05'],
          [57, 303, '2024-02-01'],
          [58, 303, '2024-02-04'],
          [59, 303, '2024-02-08'],
          [60, 303, '2024-02-11'],
          [61, 303, '2024-02-15'],
          [62, 303, '2024-02-18'],
          [63, 303, '2024-02-22'],
          [64, 303, '2024-02-25'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'max_7day_posts', 'avg_weekly_posts'],
      rows: [[101, 4, '1.2500'], [103, 1, '0.2500']],
    },
    'boundaries-and-equality': {
      columns: ['user_id', 'max_7day_posts', 'avg_weekly_posts'],
      rows: [[201, 4, '2.0000'], [202, 2, '0.5000'], [204, 4, '1.0000']],
    },
    'steady-posters': {
      columns: ['user_id', 'max_7day_posts', 'avg_weekly_posts'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the user, one row per user who posted between 1 and 28 February.',
      why: 'The answer lists bursty users, each with their two numbers.',
      how: 'In the sample users 101 and 103 survive the HAVING test; 102 and 104 do not.',
      alternatives: 'Starting from a list of users would include people with no February posts, who cannot burst.',
      tradeoff: 'Grouping posts by user gives exactly the users who have something to measure.',
      when: 'Per-user reports built from an activity table.',
    },
    {
      line: 2,
      what: 'Opens a subquery counting posts in a 7-day window, and takes the largest such count per user.',
      why: 'The busiest 7 consecutive days always start on a day the user posted, so trying each post’s date is enough.',
      how: 'For user 101 the windows starting on 3, 4, 5, 6 and 20 February hold 4, 3, 2, 1 and 1 posts; the maximum is 4.',
      alternatives: 'count(*) over (partition by user_id order by post_date range between current row and interval \'6 days\' following) is the window form.',
      tradeoff: 'The correlated subquery is drawable but recounts for every post; the window counts in one pass.',
      when: 'Sliding-window counts when window functions are not available.',
    },
    {
      line: 3,
      what: 'Counts only the same user’s posts inside the window.',
      why: 'A burst is about one person’s activity, not the whole board.',
      how: 'The window from 3 February for user 101 never sees user 102’s post on 9 February.',
      alternatives: 'A self-join of posts on user_id with a GROUP BY per anchor post builds the same counts.',
      tradeoff: 'The correlation keeps the outer query grouped by user only, which keeps it a single SELECT.',
      when: 'Per-entity counts computed inside a subquery.',
    },
    {
      line: 4,
      what: 'Limits the window to the anchor day and the six days after it, seven days in all.',
      why: 'Seven consecutive days is the burst period the question defines.',
      how: 'Anchored on 3 February, the window runs from 3 to 9 February inclusive.',
      alternatives: "p.post_date + interval '6 days' gives a timestamp; adding the integer 6 keeps a plain date.",
      tradeoff: 'BETWEEN is inclusive at both ends, which is exactly right for whole days.',
      when: 'Fixed-length windows over dates.',
    },
    {
      line: 5,
      what: 'Keeps the window inside the period, then names the largest count max_7day_posts.',
      why: 'Only posts dated 1 to 28 February are considered, so later posts must not swell a late window.',
      how: 'User 202’s window from 27 February would include 29 February, 1 and 2 March without this line; with it, it holds 2.',
      alternatives: 'least(p.post_date + 6, date \'2024-02-28\') as the upper bound does the same in one condition.',
      tradeoff: 'A separate condition reads clearly as “and still inside the period”.',
      when: 'Clipping a sliding window to a reporting period.',
    },
    {
      line: 6,
      what: 'Computes the average posts per week: February posts divided by 4, shown to four decimals.',
      why: 'The period is exactly 4 weeks, so the weekly average is the count over 4.',
      how: 'User 101 has 5 posts, so 5 / 4 = 1.2500; user 103 has 1, so 0.2500.',
      alternatives: 'count(*) / 4.0 also avoids integer division but gives many trailing digits.',
      tradeoff: 'The numeric cast keeps the fraction; round(…, 4) matches the four decimals of the source’s example.',
      when: 'Any average that divides a count by a fixed number.',
    },
    {
      line: 7,
      what: 'Reads every post as p, the anchor of a possible window.',
      why: 'Each post both counts towards its user’s total and starts a candidate window.',
      how: 'The sample has fifteen posts by four users.',
      alternatives: 'A join of posts to itself would make each pair visible but needs a second grouping level.',
      tradeoff: 'One table in FROM keeps the per-user count and the anchor list the same rows.',
      when: 'Queries where every row is both counted and used as a reference point.',
    },
    {
      line: 8,
      what: 'Keeps only posts dated 1 to 28 February 2024.',
      why: 'The question measures exactly these four weeks, so other posts are neither counted nor used as anchors.',
      how: 'User 203’s January posts and user 202’s 29 February and March posts are removed here.',
      alternatives: "post_date >= '2024-02-01' and post_date < '2024-02-29' is the half-open form of the same range.",
      tradeoff: 'BETWEEN on a date column is inclusive and easy to read for a closed range of days.',
      when: 'Reporting on a fixed calendar period.',
    },
    {
      line: 9,
      what: 'Makes one group per user out of the February posts.',
      why: 'Both the maximum window and the average are per user.',
      how: 'User 104’s five posts form one group, with windows of 2, 1, 1, 2 and 1.',
      alternatives: 'Grouping by user and anchor date first would need an outer query to take the maximum.',
      tradeoff: 'Pushing the window count into a subquery lets one GROUP BY do both jobs.',
      when: 'Per-user aggregates that combine several measures.',
    },
    {
      line: 10,
      what: 'Starts the burst test by recomputing the largest 7-day count for the group.',
      why: 'PostgreSQL does not let HAVING refer to the select-list name max_7day_posts.',
      how: 'For user 101 this is 4 again, the same value as in the select list.',
      alternatives: 'A CTE or derived table would let the outer query filter on the named column instead.',
      tradeoff: 'Repeating the expression keeps a single drawable SELECT at the cost of duplication.',
      when: 'Filtering on an aggregate that is also displayed.',
    },
    {
      line: 11,
      what: 'Repeats the same-user condition inside the recomputed window count.',
      why: 'The HAVING version must count exactly the same posts as the select-list version.',
      how: 'User 104’s window from 1 February counts only their posts on 1 and 7 February.',
      alternatives: 'Any difference between the two copies would make the test and the display disagree.',
      tradeoff: 'Copying the subquery word for word is the safest way to keep them identical.',
      when: 'Wherever an expression must be repeated in HAVING.',
    },
    {
      line: 12,
      what: 'Repeats the seven-day window bounds in the recomputed count.',
      why: 'The burst is measured over the same seven days as the displayed maximum.',
      how: 'User 201’s window from 1 to 7 February holds posts on 1, 2, 3 and 4 February: 4.',
      alternatives: 'p.post_date + 6 could be written p.post_date + integer \'6\'; the plain number is clearer.',
      tradeoff: 'Date plus integer is PostgreSQL-specific but compact and exact for days.',
      when: 'Sliding windows of whole days.',
    },
    {
      line: 13,
      what: 'Clips the window to 28 February and keeps users whose best window is at least twice their weekly average.',
      why: 'Twice count / 4 is count / 2, so the test compares the best window with half the February posts.',
      how: 'User 101: 4 ≥ 5 / 2 = 2.5, kept. User 201: 4 ≥ 8 / 2 = 4, kept because equality counts. User 104: 2 ≥ 2.5 fails.',
      alternatives: '>= 2 * round(count(*)::numeric / 4, 4) compares with the rounded average; it is exact here since n / 4 has at most two decimals.',
      tradeoff: 'Comparing with count / 2 avoids any rounding in the test itself.',
      when: 'Thresholds that scale with a group’s own average.',
    },
    {
      line: 14,
      what: 'Sorts the bursty users by id and ends the statement.',
      why: 'The question asks for ascending user_id.',
      how: 'User 101 is listed before user 103.',
      alternatives: 'ORDER BY 1 sorts by the first column and gives the same order.',
      tradeoff: 'Naming the column is clearer and survives a reordered select list.',
      when: 'Every list with a required order.',
    },
  ],
  alternatives: [
    {
      name: 'Sliding window with RANGE … FOLLOWING',
      sql: `with feb as (
  select user_id, post_date
  from posts
  where post_date between '2024-02-01' and '2024-02-28'
),
windows as (
  select user_id,
         count(*) over (partition by user_id order by post_date
                        range between current row and interval '6 days' following) as cnt
  from feb
)
select user_id,
       max(cnt) as max_7day_posts,
       round(count(*)::numeric / 4, 4) as avg_weekly_posts
from windows
group by user_id
having max(cnt) >= count(*)::numeric / 2
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'A RANGE frame from the current day to 6 days later counts each post’s 7-day window in one pass over the February posts.',
      readability: 'Reads as “count the next seven days for each post”, once window frames are familiar.',
      performance: 'One sort per user instead of a subquery per post: much faster on long histories.',
      prefer: 'This on real data; the reference while learning, because each window can be checked by hand.',
    },
    {
      name: 'Windows not clipped to February',
      sql: `with p as (
  select p1.user_id, count(*) as cnt
  from posts p1
  join posts p2
    on p2.user_id = p1.user_id
   and p2.post_date between p1.post_date and p1.post_date + 6
  group by p1.user_id, p1.post_id
),
t as (
  select user_id, count(*) / 4.0 as avg_weekly_posts
  from posts
  where post_date between '2024-02-01' and '2024-02-28'
  group by user_id
)
select p.user_id, max(p.cnt) as max_7day_posts, round(t.avg_weekly_posts, 4) as avg_weekly_posts
from p
join t on t.user_id = p.user_id
group by p.user_id, t.avg_weekly_posts
having max(p.cnt) >= t.avg_weekly_posts * 2
order by p.user_id;`,
      verdict: 'differs',
      differsOn: ['boundaries-and-equality'],
      explanation: 'Only the average is limited to February; windows may start in January or run into March, so user 203’s January burst makes them bursty and user 202’s window grows to 5.',
      readability: 'Splits the two measures into named steps, which is easy to follow.',
      performance: 'The self-join is quadratic per user, like the reference.',
      prefer: 'The reference: the question says only 1–28 February posts are considered.',
    },
  ],
  debugging: [
    {
      name: 'Integer division for the weekly average',
      sql: `select p.user_id,
       max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) as max_7day_posts,
       count(*) / 4 as avg_weekly_posts
from posts p
where p.post_date between '2024-02-01' and '2024-02-28'
group by p.user_id
having max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) >= 2 * (count(*) / 4)
order by p.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'boundaries-and-equality'],
      what: 'No error, but averages lose their fractions (5 / 4 shows as 1) and user 104 wrongly passes the test.',
      where: 'count(*) / 4 divides two integers.',
      why: 'PostgreSQL integer division truncates, so 2 * (5 / 4) is 2 instead of 2.5, and a best window of 2 passes.',
      diagnose: 'Averages that are always whole numbers are the giveaway.',
      fix: 'Cast first: count(*)::numeric / 4, and compare with count(*)::numeric / 2.',
      prevent: 'Whenever a count is divided, make one side numeric before dividing.',
    },
    {
      name: 'MySQL DATE_ADD for the window end',
      sql: `select p.user_id,
       max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and date_add(p.post_date, interval 6 day))) as max_7day_posts
from posts p
group by p.user_id;`,
      errorPattern: 'syntax error at or near "6"',
      what: 'PostgreSQL refuses to parse the statement.',
      where: 'interval 6 day inside date_add(…).',
      why: 'PostgreSQL needs a quoted interval such as interval \'6 days\', or simply date + 6.',
      diagnose: 'The syntax error points at the 6 right after the word interval.',
      fix: 'Write p.post_date + 6.',
      prevent: 'In PostgreSQL add days to a date with + and an integer.',
    },
  ],
  experiments: [
    {
      name: 'Strictly more than twice',
      hypothesis: 'Changing >= to > drops user 201, whose best window equals exactly twice their average.',
      caseId: 'boundaries-and-equality',
      before: REFERENCE,
      after: `select p.user_id,
       max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) as max_7day_posts,
       round(count(*)::numeric / 4, 4) as avg_weekly_posts
from posts p
where p.post_date between '2024-02-01' and '2024-02-28'
group by p.user_id
having max((select count(*) from posts q
            where q.user_id = p.user_id
              and q.post_date between p.post_date and p.post_date + 6
              and q.post_date <= '2024-02-28')) > count(*)::numeric / 2
order by p.user_id;`,
      why: 'User 201 has 4 against a threshold of exactly 4, which only >= accepts.',
      conclusion: '“At least twice” means >=; boundary data is how you check the operator.',
      changesResult: true,
    },
    {
      name: 'User 102 posts one extra day',
      hypothesis: 'An extra post by user 102 on 3 February raises both their best window and their average, and they stay below the bar.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into posts (post_id, user_id, post_date) values (16, 102, '2024-02-03')"],
      why: 'User 102 now has 5 posts (threshold 2.5) and a best window of 2, from 2 to 8 February.',
      conclusion: 'A post adds to the average as well as the window, so one extra post rarely makes a steady poster bursty.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood notice board app wants to spot users whose posting suddenly spikes, which can mean a lost pet, a sale, or a spam account, in February 2024.',
    statement: 'Considering only posts dated 1 to 28 February 2024 (exactly 4 weeks), a user is bursty if some 7 consecutive days contain at least twice their average weekly posts. Return user_id, max_7day_posts (the most posts in any 7 consecutive days) and avg_weekly_posts (February posts divided by 4) for bursty users, ordered by user_id.',
    objective: 'Build a sliding 7-day count with a correlated subquery and compare it with a per-user average in HAVING.',
    assumptions: ['Both the average and every 7-day window use only posts dated 1–28 February.', 'Exactly twice the average counts as bursty (at least twice).', 'avg_weekly_posts is shown to four decimals; the burst test uses the exact value.'],
    intuition: 'Each user’s busiest week must begin on a day they posted. Count forward seven days from every post, take the biggest count, and compare it with half their February total.',
    construction: ['Keep posts from 1 to 28 February.', 'For each post, count the same user’s posts in that day and the next six, still inside February.', 'Group by user: take the maximum window and count / 4 as the average.', 'Keep users whose maximum is at least count / 2.', 'Sort by user_id.'],
    processing: 'FROM posts p → WHERE date in 1–28 Feb → GROUP BY user → for each row a correlated window count, MAX over them → HAVING max ≥ count / 2 → SELECT with the average → ORDER BY user_id.',
    complexity: 'Each post rescans its user’s posts: about O(n · k) for k posts per user. The window version sorts once instead.',
    mistakes: ['Integer division making the average whole.', 'Letting windows reach outside 1–28 February.', 'Using > instead of >= for “at least twice”.'],
    hints: ['Where can the busiest 7-day period start?', 'What is twice of count / 4?', 'What does 5 / 4 give in PostgreSQL?'],
    edgeCases: ['A best window exactly equal to twice the average.', 'Posts on 31 January, 29 February and in March.', 'Several posts on one day.', 'Evenly spread posting: empty result.'],
    postgresNotes: ['MySQL DATE_ADD(d, INTERVAL 6 DAY) becomes d + 6 (or d + interval \'6 days\') in PostgreSQL.', 'PostgreSQL integer / integer truncates (5 / 4 = 1); MySQL returns 1.2500. Cast to numeric before dividing.', 'PostgreSQL does not allow a select-list alias in HAVING, so the aggregate is repeated.'],
    practice: 'Also return the first day of each bursty user’s busiest 7-day period.',
  },
};
