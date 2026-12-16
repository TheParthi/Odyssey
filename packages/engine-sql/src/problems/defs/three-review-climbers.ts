import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.name, c.rating - a.rating as improvement_score
from employees e
join performance_reviews c on c.employee_id = e.employee_id
join performance_reviews b on b.employee_id = e.employee_id
join performance_reviews a on a.employee_id = e.employee_id
where c.review_date = (select max(x.review_date) from performance_reviews x where x.employee_id = e.employee_id)
  and b.review_date = (select max(y.review_date) from performance_reviews y where y.employee_id = e.employee_id and y.review_date < c.review_date)
  and a.review_date = (select max(z.review_date) from performance_reviews z where z.employee_id = e.employee_id and z.review_date < b.review_date)
  and a.rating < b.rating and b.rating < c.rating
order by improvement_score desc, e.name;`;

export const threeReviewClimbers: SqlProblemDef = {
  id: 'three-review-climbers',
  title: 'Employees rising over their last three reviews',
  catalogueIds: ['lc3580'],
  interpreted: false,
  area: 14,
  concepts: ['latest, second-latest and third-latest row with MAX subqueries', 'a three-way self-join on one employee', 'strictly increasing ratings', 'fewer than three reviews drop out', 'ROW_NUMBER as the window version'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a regional logistics company.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'The employee’s full name.' },
      ],
    },
    {
      name: 'performance_reviews',
      meaning: 'Formal performance reviews. An employee has at most one review on any given day.',
      columns: [
        { name: 'review_id', type: 'integer', primaryKey: true, meaning: 'Review number.' },
        { name: 'employee_id', type: 'integer', references: 'employees.employee_id', meaning: 'The employee who was reviewed.' },
        { name: 'review_date', type: 'date', meaning: 'Day of the review.' },
        { name: 'rating', type: 'integer', meaning: 'Rating from 1 (poor) to 5 (outstanding).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Emeka climbs 1, 2, 5 (+4). Dana’s last three are 1, 3, 4 (+3) even though her oldest review was a 5. Asha’s last three are 3, 4, 5 (+2). Bruno dips at the end and Chen has only two reviews.',
      rows: {
        employees: [
          [1, 'Asha Verma'],
          [2, 'Bruno Silva'],
          [3, 'Chen Wei'],
          [4, 'Dana Kowalski'],
          [5, 'Emeka Obi'],
        ],
        performance_reviews: [
          [1, 1, '2023-03-01', 2],
          [2, 1, '2023-09-01', 3],
          [3, 1, '2024-03-01', 4],
          [4, 1, '2024-09-01', 5],
          [5, 2, '2023-06-15', 1],
          [6, 2, '2023-12-15', 4],
          [7, 2, '2024-06-15', 3],
          [8, 3, '2024-01-10', 2],
          [9, 3, '2024-07-10', 4],
          [10, 4, '2023-02-01', 5],
          [11, 4, '2023-08-01', 1],
          [12, 4, '2024-02-01', 3],
          [13, 4, '2024-08-01', 4],
          [14, 5, '2023-05-01', 1],
          [15, 5, '2023-11-01', 2],
          [16, 5, '2024-05-01', 5],
        ],
      },
    },
    {
      id: 'ties-and-plateaus',
      name: 'Ties, a plateau and unsorted rows',
      why: 'Leo and Zara both improve by 2, so the name decides. Mina goes 3, 3, 4, which is not strictly rising. Ivan’s reviews are stored newest first and his last three are 2, 3, 5 (+3).',
      rows: {
        employees: [
          [10, 'Zara Ahmed'],
          [11, 'Leo Park'],
          [12, 'Mina Sato'],
          [13, 'Ivan Petrov'],
        ],
        performance_reviews: [
          [1, 10, '2024-01-05', 2],
          [2, 10, '2024-04-05', 3],
          [3, 10, '2024-07-05', 4],
          [4, 11, '2024-02-01', 1],
          [5, 11, '2024-05-01', 2],
          [6, 11, '2024-08-01', 3],
          [7, 12, '2024-01-20', 3],
          [8, 12, '2024-04-20', 3],
          [9, 12, '2024-07-20', 4],
          [10, 13, '2024-09-01', 5],
          [11, 13, '2024-06-01', 3],
          [12, 13, '2024-03-01', 2],
          [13, 13, '2023-12-01', 5],
        ],
      },
    },
    {
      id: 'no-climbers',
      name: 'Nobody climbs three times',
      why: 'One employee falls, one holds steady and one has only two reviews, so nobody qualifies and the answer is empty.',
      rows: {
        employees: [
          [20, 'Rosa Lind'],
          [21, 'Omar Said'],
          [22, 'Kim Ito'],
        ],
        performance_reviews: [
          [1, 20, '2024-01-15', 5],
          [2, 20, '2024-06-15', 4],
          [3, 20, '2024-11-15', 3],
          [4, 21, '2024-02-10', 4],
          [5, 21, '2024-07-10', 4],
          [6, 21, '2024-12-10', 4],
          [7, 22, '2024-03-03', 1],
          [8, 22, '2024-09-03', 5],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'improvement_score'],
      rows: [[5, 'Emeka Obi', 4], [4, 'Dana Kowalski', 3], [1, 'Asha Verma', 2]],
    },
    'ties-and-plateaus': {
      columns: ['employee_id', 'name', 'improvement_score'],
      rows: [[13, 'Ivan Petrov', 3], [11, 'Leo Park', 2], [10, 'Zara Ahmed', 2]],
    },
    'no-climbers': {
      columns: ['employee_id', 'name', 'improvement_score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee and the rise from the oldest to the newest of their last three ratings.',
      why: 'The question reports improvement_score as the latest rating minus the earliest of the three.',
      how: 'Emeka’s three are 1, 2 and 5, so his improvement_score is 5 - 1 = 4.',
      alternatives: 'max(rating) - min(rating) over the three gives the same number only because the ratings strictly rise.',
      tradeoff: 'Subtracting the named rows says exactly what the question means.',
      when: 'Before-and-after differences across a fixed window of rows.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table `e`.',
      why: 'The answer lists employees with their names, and the three reviews are attached to each one.',
      how: 'Five employees in the sample, Asha to Emeka.',
      alternatives: 'Starting from the reviews and joining employees last gives the same rows.',
      tradeoff: 'Starting from the person makes every subquery read “for this employee”.',
      when: 'Per-person reports built from several of their rows.',
    },
    {
      line: 3,
      what: 'Attaches a review as `c`, the candidate for the most recent one.',
      why: 'The newest rating is one of the three values to compare.',
      how: 'Asha gets four candidate rows for c; line 6 keeps only her 2024-09-01 review.',
      alternatives: 'A correlated subquery in SELECT could fetch the latest rating without a join.',
      tradeoff: 'A join keeps the rating as a column that WHERE can compare with the others.',
      when: 'Placing several rows of one group side by side.',
    },
    {
      line: 4,
      what: 'Attaches a second copy of the reviews as `b`, the candidate for the middle review.',
      why: 'The middle rating must sit strictly between the other two.',
      how: 'For Asha, line 7 keeps only her 2024-03-01 review, rated 4.',
      alternatives: 'LAG(rating) over the employee’s reviews would read the previous rating directly.',
      tradeoff: 'The self-join avoids window functions so the logical trace can draw it, but multiplies rows first.',
      when: 'Comparing consecutive rows without window functions.',
    },
    {
      line: 5,
      what: 'Attaches a third copy as `a`, the candidate for the oldest of the three.',
      why: 'The improvement is measured from this review.',
      how: 'For Asha, line 8 keeps only her 2023-09-01 review, rated 3.',
      alternatives: 'LAG(rating, 2) would reach two reviews back in one call.',
      tradeoff: 'Three copies of the table cost more rows before WHERE, which the subqueries quickly trim.',
      when: 'Three-step patterns in a history table.',
    },
    {
      line: 6,
      what: 'Keeps `c` only if it is the employee’s latest review.',
      why: 'The window of three must end at the most recent review.',
      how: 'Dana’s latest review is 2024-08-01, rated 4.',
      alternatives: 'not exists (a later review for the same employee) says the same thing.',
      tradeoff: 'MAX reads directly as “the latest” and relies on one review per day.',
      when: 'Picking the last row of each group.',
    },
    {
      line: 7,
      what: 'Keeps `b` only if it is the latest review before `c`.',
      why: 'The middle review is the one immediately before the newest.',
      how: 'Dana’s latest review before 2024-08-01 is 2024-02-01, rated 3.',
      alternatives: 'ROW_NUMBER ordered by date descending would call this review number 2.',
      tradeoff: 'Each subquery depends on the previous one, which reads like stepping back in time.',
      when: 'Finding the previous row of a group without LAG.',
    },
    {
      line: 8,
      what: 'Keeps `a` only if it is the latest review before `b`.',
      why: 'The oldest of the three is the one immediately before the middle review.',
      how: 'Dana’s review before 2024-02-01 is 2023-08-01, rated 1; her older 5 is outside the window.',
      alternatives: 'With fewer than three reviews this MAX finds nothing, so the employee drops out automatically.',
      tradeoff: 'No separate count(*) >= 3 check is needed, but that rule is now implicit.',
      when: 'Requiring a minimum history length.',
    },
    {
      line: 9,
      what: 'Keeps the employee only if the three ratings rise strictly.',
      why: 'The question asks for steady improvement: each review better than the one before.',
      how: 'Bruno’s 1, 4, 3 fails because 4 < 3 is false; Asha’s 3, 4, 5 passes.',
      alternatives: '<= would also accept flat stretches such as 3, 3, 4.',
      tradeoff: 'Two strict comparisons state the rule exactly.',
      when: 'Detecting monotone trends.',
    },
    {
      line: 10,
      what: 'Sorts by improvement, largest first, then by name, and ends the statement.',
      why: 'The question fixes this order, and the name breaks ties.',
      how: 'Emeka (4), then Dana (3), then Asha (2).',
      alternatives: 'ORDER BY 3 DESC, 2 sorts by position.',
      tradeoff: 'Output names in ORDER BY say what is sorted.',
      when: 'Ranked lists with a name tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER over the newest reviews',
      sql: `with numbered as (
  select employee_id, rating,
         row_number() over (partition by employee_id order by review_date desc) as rn
  from performance_reviews
), last3 as (
  select employee_id,
         max(case when rn = 1 then rating end) as r1,
         max(case when rn = 2 then rating end) as r2,
         max(case when rn = 3 then rating end) as r3
  from numbered
  where rn <= 3
  group by employee_id
)
select e.employee_id, e.name, l.r1 - l.r3 as improvement_score
from last3 l
join employees e on e.employee_id = l.employee_id
where l.r3 < l.r2 and l.r2 < l.r1
order by improvement_score desc, e.name;`,
      verdict: 'equivalent',
      explanation: 'Numbers each employee’s reviews from newest, pivots the first three into columns and compares them. A missing third review leaves r3 NULL, which fails the comparison.',
      readability: 'Shows “the last three” directly as numbers 1, 2, 3.',
      performance: 'One sort per employee instead of repeated subqueries.',
      prefer: 'This on large tables; the self-join when the logical trace should be drawn.',
    },
    {
      name: 'Allowing flat stretches',
      sql: `select e.employee_id, e.name, c.rating - a.rating as improvement_score
from employees e
join performance_reviews c on c.employee_id = e.employee_id
join performance_reviews b on b.employee_id = e.employee_id
join performance_reviews a on a.employee_id = e.employee_id
where c.review_date = (select max(x.review_date) from performance_reviews x where x.employee_id = e.employee_id)
  and b.review_date = (select max(y.review_date) from performance_reviews y where y.employee_id = e.employee_id and y.review_date < c.review_date)
  and a.review_date = (select max(z.review_date) from performance_reviews z where z.employee_id = e.employee_id and z.review_date < b.review_date)
  and a.rating <= b.rating and b.rating <= c.rating
order by improvement_score desc, e.name;`,
      verdict: 'differs',
      differsOn: ['ties-and-plateaus', 'no-climbers'],
      explanation: 'Non-strict comparisons accept Mina’s 3, 3, 4 and even Omar’s 4, 4, 4 with a score of 0.',
      readability: 'Identical apart from two characters.',
      performance: 'The same.',
      prefer: 'The reference: the question asks for strictly rising ratings.',
    },
  ],
  debugging: [
    {
      name: 'Only first and last compared',
      sql: `select e.employee_id, e.name, c.rating - a.rating as improvement_score
from employees e
join performance_reviews c on c.employee_id = e.employee_id
join performance_reviews b on b.employee_id = e.employee_id
join performance_reviews a on a.employee_id = e.employee_id
where c.review_date = (select max(x.review_date) from performance_reviews x where x.employee_id = e.employee_id)
  and b.review_date = (select max(y.review_date) from performance_reviews y where y.employee_id = e.employee_id and y.review_date < c.review_date)
  and a.review_date = (select max(z.review_date) from performance_reviews z where z.employee_id = e.employee_id and z.review_date < b.review_date)
  and a.rating < c.rating
order by improvement_score desc, e.name;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-plateaus'],
      what: 'No error, but employees whose middle review dipped or stalled are listed.',
      where: 'The final condition `a.rating < c.rating`.',
      why: 'Comparing only the ends ignores the middle review: Bruno’s 1, 4, 3 passes because 1 < 3.',
      diagnose: 'Check each listed employee’s middle rating: some are not between the other two.',
      fix: 'Require `a.rating < b.rating and b.rating < c.rating`.',
      prevent: 'A “consistently rising” rule needs a comparison for every consecutive pair.',
    },
    {
      name: 'LAG in WHERE',
      sql: `select employee_id, rating
from performance_reviews
where rating > lag(rating) over (partition by employee_id order by review_date);`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`lag(rating) over (…)` inside WHERE.',
      why: 'Window functions are computed after WHERE has already filtered the rows, so WHERE cannot use them.',
      diagnose: 'A “window functions are not allowed in WHERE” error.',
      fix: 'Compute LAG in a CTE or subquery and filter one level up, or use the self-join form.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, HAVING, then windows, then ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Asha has a weaker fifth review',
      hypothesis: 'A new review rated 3 makes Asha’s last three 4, 5, 3, so she leaves the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into performance_reviews (review_id, employee_id, review_date, rating) values (17, 1, '2025-03-01', 3)"],
      changesResult: true,
      why: 'The window of three always ends at the newest review, so one new review shifts it.',
      conclusion: 'Only the most recent three reviews matter; older successes do not keep someone on the list.',
    },
    {
      name: 'NOT EXISTS for the latest review',
      hypothesis: 'Saying “no later review exists” picks the same latest review as MAX.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace(
        'where c.review_date = (select max(x.review_date) from performance_reviews x where x.employee_id = e.employee_id)',
        'where not exists (select 1 from performance_reviews x where x.employee_id = e.employee_id and x.review_date > c.review_date)',
      ),
      changesResult: false,
      why: 'With one review per day, the review that has no later one is exactly the one with the maximum date.',
      conclusion: 'MAX and NOT EXISTS are two spellings of “the latest”.',
    },
  ],
  teaching: {
    scenario: 'A logistics company wants to recognise staff who have improved at every one of their last three performance reviews.',
    statement: 'For each employee with at least three reviews, take their three most recent reviews. Keep employees whose ratings strictly increase across those three, oldest to newest, and report employee_id, name and improvement_score (newest rating minus the oldest of the three). Order by improvement_score descending, then name.',
    objective: 'Find the latest three rows of a group without window functions, using MAX subqueries that each step one review back, and test a strict trend.',
    assumptions: ['An employee has at most one review per day.', 'Ratings are whole numbers from 1 to 5.', 'Reviews older than the last three are ignored.'],
    intuition: 'Find the newest review, then the newest one before it, then the newest one before that; if the three ratings go up each time, subtract the first from the last.',
    construction: ['Join employees to three copies of the reviews: c, b and a.', 'Make c the latest review with a MAX subquery.', 'Make b the latest review before c, and a the latest before b.', 'Require a < b < c on ratings.', 'Report c - a and sort.'],
    processing: 'FROM employees → JOIN c, b, a → WHERE picks latest, previous and the one before, then checks the strict rise → SELECT the difference → ORDER BY.',
    complexity: 'Each employee’s reviews are joined three ways, then trimmed by indexed MAX lookups; small per-employee histories keep this cheap.',
    mistakes: ['Comparing only the oldest and newest rating.', 'Using <= so flat stretches pass.', 'Taking the first three reviews ever instead of the last three.', 'Using LAG inside WHERE.'],
    hints: ['How do you find the latest review before a given date?', 'What happens to MAX when an employee has only two reviews?', 'How many comparisons does “strictly rising across three” need?'],
    edgeCases: ['Fewer than three reviews.', 'A plateau such as 3, 3, 4.', 'An old high rating outside the window.', 'Ties on improvement_score, broken by name.', 'Nobody improving: empty.'],
    postgresNotes: ['PostgreSQL and MySQL 8 both support ROW_NUMBER and LAG; neither allows them in WHERE.', 'Date comparison with < works directly on date columns in both databases.'],
    practice: 'Change the query to require four strictly rising reviews instead of three.',
  },
};
