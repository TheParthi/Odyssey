import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.course_name as first_course,
       b.course_name as second_course,
       count(*) as transition_count
from course_completions a
join course_completions b on b.user_id = a.user_id
where b.completion_date = (select min(n.completion_date) from course_completions n
                           where n.user_id = a.user_id and n.completion_date > a.completion_date)
  and (select count(*) from course_completions t where t.user_id = a.user_id) >= 5
  and (select avg(r.course_rating) from course_completions r where r.user_id = a.user_id) >= 4
group by a.course_name, b.course_name
order by transition_count desc, first_course, second_course;`;

const LEAD_FORM = `with top_users as (
  select user_id
  from course_completions
  group by user_id
  having count(*) >= 5 and avg(course_rating) >= 4
),
steps as (
  select c.course_name as first_course,
         lead(c.course_name) over (partition by c.user_id order by c.completion_date) as second_course
  from course_completions c
  join top_users u on u.user_id = c.user_id
)
select first_course, second_course, count(*) as transition_count
from steps
where second_course is not null
group by first_course, second_course
order by transition_count desc, first_course, second_course;`;

export const topPerformerCoursePairs: SqlProblemDef = {
  id: 'top-performer-course-pairs',
  title: 'Which course top learners take next',
  catalogueIds: ['lc3764'],
  interpreted: false,
  area: 14,
  concepts: ['a self-join pairing each row with the next one', 'the “next” row as MIN of later dates', 'qualifying users with correlated COUNT and AVG', 'counting pairs with GROUP BY on two columns', 'LEAD as the window version'],
  tables: [
    {
      name: 'course_completions',
      meaning: 'Courses learners finished on an online data-skills school, with the rating each learner gave. A learner finishes at most one course per day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The learner who finished the course.' },
        { name: 'course_id', type: 'integer', primaryKey: true, meaning: 'Course number; a learner finishes each course once.' },
        { name: 'course_name', type: 'text', meaning: 'Course title; one title per course_id.' },
        { name: 'completion_date', type: 'date', meaning: 'Day the learner finished the course.' },
        { name: 'course_rating', type: 'integer', meaning: 'Stars from 1 to 5 the learner gave the course.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Learners 1, 2 and 5 are top performers (5 has exactly 5 courses and exactly a 4.0 average). Learner 3 averages 3.4 and learner 4 has only 4 courses, so their transitions are ignored.',
      rows: {
        course_completions: [
          [1, 101, 'SQL Basics', '2025-01-05', 5],
          [1, 102, 'Python Intro', '2025-01-20', 4],
          [1, 103, 'Data Viz', '2025-02-10', 5],
          [1, 104, 'Statistics', '2025-03-01', 4],
          [1, 105, 'Machine Learning', '2025-03-25', 4],
          [2, 101, 'SQL Basics', '2025-01-08', 5],
          [2, 102, 'Python Intro', '2025-01-30', 5],
          [2, 104, 'Statistics', '2025-02-18', 4],
          [2, 103, 'Data Viz', '2025-03-05', 4],
          [2, 105, 'Machine Learning', '2025-04-02', 5],
          [2, 106, 'Deep Learning', '2025-05-10', 4],
          [3, 101, 'SQL Basics', '2025-01-03', 3],
          [3, 102, 'Python Intro', '2025-01-25', 4],
          [3, 103, 'Data Viz', '2025-02-14', 3],
          [3, 104, 'Statistics', '2025-03-10', 4],
          [3, 105, 'Machine Learning', '2025-04-01', 3],
          [4, 101, 'SQL Basics', '2025-02-01', 5],
          [4, 102, 'Python Intro', '2025-02-15', 5],
          [4, 103, 'Data Viz', '2025-03-01', 5],
          [4, 104, 'Statistics', '2025-03-20', 5],
          [5, 102, 'Python Intro', '2025-01-02', 4],
          [5, 101, 'SQL Basics', '2025-01-18', 4],
          [5, 103, 'Data Viz', '2025-02-07', 4],
          [5, 104, 'Statistics', '2025-02-28', 4],
          [5, 105, 'Machine Learning', '2025-03-30', 4],
        ],
      },
    },
    {
      id: 'tied-counts',
      name: 'Ties on count and on first course',
      why: 'Two pairs tie at 2 and four tie at 1, two of which share the first course Biology, so both name tie-breakers are needed. Learner 7 finished courses in an order unrelated to their ids, and learner 9 (average 3.8) must not count.',
      rows: {
        course_completions: [
          [7, 30, 'Chemistry', '2025-06-01', 5],
          [7, 10, 'Algebra', '2025-06-15', 5],
          [7, 50, 'Economics', '2025-07-01', 5],
          [7, 20, 'Biology', '2025-07-20', 5],
          [7, 40, 'Drawing', '2025-08-05', 5],
          [8, 10, 'Algebra', '2025-06-03', 4],
          [8, 50, 'Economics', '2025-06-20', 4],
          [8, 20, 'Biology', '2025-07-02', 5],
          [8, 30, 'Chemistry', '2025-07-25', 4],
          [8, 40, 'Drawing', '2025-08-10', 4],
          [9, 10, 'Algebra', '2025-06-05', 4],
          [9, 20, 'Biology', '2025-06-25', 4],
          [9, 30, 'Chemistry', '2025-07-15', 4],
          [9, 40, 'Drawing', '2025-08-01', 4],
          [9, 50, 'Economics', '2025-08-20', 3],
        ],
      },
    },
    {
      id: 'no-top-performers',
      name: 'No top performers',
      why: 'One learner finished only four courses and the other has five courses but a 3.6 average, so no sequence is counted and the answer is empty.',
      rows: {
        course_completions: [
          [11, 101, 'SQL Basics', '2025-03-01', 5],
          [11, 102, 'Python Intro', '2025-03-15', 5],
          [11, 103, 'Data Viz', '2025-04-01', 5],
          [11, 104, 'Statistics', '2025-04-20', 5],
          [12, 101, 'SQL Basics', '2025-03-02', 4],
          [12, 102, 'Python Intro', '2025-03-18', 3],
          [12, 103, 'Data Viz', '2025-04-05', 4],
          [12, 104, 'Statistics', '2025-04-25', 3],
          [12, 105, 'Machine Learning', '2025-05-15', 4],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['first_course', 'second_course', 'transition_count'],
      rows: [['Data Viz', 'Statistics', 2], ['SQL Basics', 'Python Intro', 2], ['Statistics', 'Machine Learning', 2], ['Data Viz', 'Machine Learning', 1], ['Machine Learning', 'Deep Learning', 1], ['Python Intro', 'Data Viz', 1], ['Python Intro', 'SQL Basics', 1], ['Python Intro', 'Statistics', 1], ['SQL Basics', 'Data Viz', 1], ['Statistics', 'Data Viz', 1]],
    },
    'tied-counts': {
      columns: ['first_course', 'second_course', 'transition_count'],
      rows: [['Algebra', 'Economics', 2], ['Economics', 'Biology', 2], ['Biology', 'Chemistry', 1], ['Biology', 'Drawing', 1], ['Chemistry', 'Algebra', 1], ['Chemistry', 'Drawing', 1]],
    },
    'no-top-performers': {
      columns: ['first_course', 'second_course', 'transition_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Names the earlier course of each pair.',
      why: 'A transition is “finished this course, then that one”; first_course is the “this”.',
      how: 'For learner 1, the row SQL Basics (2025-01-05) is paired with the next course, so first_course is SQL Basics.',
      alternatives: 'Reporting a.course_id would identify the course too, but the question reports names.',
      tradeoff: 'Names are readable; they rely on one name per course id.',
      when: 'Sequence reports such as “what do people do next”.',
    },
    {
      line: 2,
      what: 'Names the course finished right after it.',
      why: 'second_course is the immediate successor in the same learner’s timeline.',
      how: 'Learner 1 finished Python Intro on 2025-01-20, the first date after 2025-01-05, so it pairs with SQL Basics.',
      alternatives: 'lead(course_name) over (partition by user_id order by completion_date) reads the next name directly.',
      tradeoff: 'The self-join needs the WHERE rule below to keep only the immediate next row.',
      when: 'Pairing consecutive events without window functions.',
    },
    {
      line: 3,
      what: 'Counts how many times each pair occurs.',
      why: 'transition_count is how often top performers moved from the first course to the second.',
      how: 'SQL Basics → Python Intro occurs for learners 1 and 2, so its count is 2.',
      alternatives: 'count(distinct a.user_id) would be the same here because a learner takes each course once.',
      tradeoff: 'count(*) counts pair rows, which is exactly the number of transitions.',
      when: 'Frequency tables of pairs or paths.',
    },
    {
      line: 4,
      what: 'Reads each completion as the earlier half of a possible pair, called `a`.',
      why: 'Every completion except a learner’s last can start a transition.',
      how: 'The sample has 25 completions; learner 1’s five rows each try to find a successor.',
      alternatives: 'A CTE that first narrows to top performers would shrink the table before pairing.',
      tradeoff: 'Filtering learners in WHERE keeps the query a single SELECT the trace can draw.',
      when: 'The left side of any self-join on an event table.',
    },
    {
      line: 5,
      what: 'Pairs each completion with every completion of the same learner, called `b`.',
      why: 'The successor must belong to the same learner; the WHERE clause then picks the right one.',
      how: 'Learner 1’s SQL Basics row is matched with all five of learner 1’s rows before filtering.',
      alternatives: 'Putting the next-date condition in the ON clause instead of WHERE gives the same inner-join result.',
      tradeoff: 'A broad join then a filter is easy to read; on large data it creates many temporary pairs.',
      when: 'Self-joins that relate rows of one group.',
    },
    {
      line: 6,
      what: 'Keeps only the pair where b is the very next completion after a.',
      why: 'Only consecutive courses count; a course three steps later is not a transition.',
      how: 'For learner 1’s SQL Basics row, the smallest later date is 2025-01-20 (Python Intro); the pairs with Data Viz and later are dropped.',
      alternatives: 'b.completion_date > a.completion_date alone would count every later course, not just the next.',
      tradeoff: 'A correlated MIN per row is clear but repeats work; LEAD does it in one sorted pass.',
      when: 'Finding the next or previous row without window functions.',
    },
    {
      line: 7,
      what: 'Limits the “later” search to the same learner and strictly later dates.',
      why: 'The minimum must be taken over this learner’s future completions only.',
      how: 'A learner’s last course has no later date, the MIN is NULL, and the row pairs with nothing.',
      alternatives: '>= instead of > would let a course pair with itself.',
      tradeoff: 'Assumes one course per learner per day, as the table promises.',
      when: 'Next-row lookups keyed by a date.',
    },
    {
      line: 8,
      what: 'Requires the learner to have finished at least five courses.',
      why: 'Only top performers’ sequences are counted, and that needs five or more completions.',
      how: 'Learner 4 has four completions, so all of learner 4’s pairs are dropped here.',
      alternatives: 'A CTE of top users joined in, or user_id in (select … group by … having …), does the same.',
      tradeoff: 'A correlated count is simple; it is re-run per row unless the planner caches it.',
      when: 'Qualifying entities by how many rows they have.',
    },
    {
      line: 9,
      what: 'Requires the learner’s average rating to be at least 4.',
      why: 'The second half of the top-performer rule.',
      how: 'Learner 3 averages (3+4+3+4+3)/5 = 3.4 and is dropped; learner 5 averages exactly 4.0 and stays.',
      alternatives: 'Both rules can share one IN (… group by user_id having count(*) >= 5 and avg(…) >= 4) subquery.',
      tradeoff: 'Two separate subqueries read like the two parts of the rule.',
      when: 'Quality thresholds on a group of rows.',
    },
    {
      line: 10,
      what: 'Makes one group per (first course, second course) pair.',
      why: 'Transitions are counted per ordered pair, across all qualifying learners.',
      how: 'The rows SQL Basics → Python Intro from learners 1 and 2 fall into one group.',
      alternatives: 'Grouping by course ids and joining names afterwards would also work.',
      tradeoff: 'Grouping by the names is enough because each course id has one name.',
      when: 'Counting pairs, edges or paths.',
    },
    {
      line: 11,
      what: 'Lists the most frequent transitions first, then alphabetically by both names.',
      why: 'The question orders by count descending, then first course and second course ascending.',
      how: 'In the tie case Algebra → Economics and Economics → Biology both have 2; then Biology → Chemistry comes before Biology → Drawing.',
      alternatives: 'Ordering by count only would leave tied pairs in an arbitrary order.',
      tradeoff: 'Two name tie-breakers make the order fully deterministic.',
      when: 'Top-N style frequency lists.',
    },
  ],
  alternatives: [
    {
      name: 'LEAD over each learner’s timeline',
      sql: LEAD_FORM,
      verdict: 'equivalent',
      explanation: 'A CTE picks top performers; LEAD gives each completion the name of the learner’s next course; the last course gets NULL and is dropped before counting.',
      readability: 'The most direct statement of “the course right after it”.',
      performance: 'One sort per learner instead of a correlated MIN per row; much better at scale.',
      prefer: 'This in production; the self-join to understand what LEAD does and to see it traced.',
    },
    {
      name: 'Any later course instead of the next one',
      sql: `select a.course_name as first_course,
       b.course_name as second_course,
       count(*) as transition_count
from course_completions a
join course_completions b on b.user_id = a.user_id
where b.completion_date > a.completion_date
  and (select count(*) from course_completions t where t.user_id = a.user_id) >= 5
  and (select avg(r.course_rating) from course_completions r where r.user_id = a.user_id) >= 4
group by a.course_name, b.course_name
order by transition_count desc, first_course, second_course;`,
      verdict: 'differs',
      differsOn: ['sample', 'tied-counts'],
      explanation: 'Every pair of courses in time order is counted, such as SQL Basics → Machine Learning, so counts grow and many non-consecutive pairs appear.',
      readability: 'Shorter, and easy to mistake for the right answer.',
      performance: 'Produces many more pairs.',
      prefer: 'The reference: only consecutive courses form a transition.',
    },
  ],
  debugging: [
    {
      name: 'Next course by id instead of by date',
      sql: `select a.course_name as first_course,
       b.course_name as second_course,
       count(*) as transition_count
from course_completions a
join course_completions b on b.user_id = a.user_id
where b.course_id = (select min(n.course_id) from course_completions n
                     where n.user_id = a.user_id and n.course_id > a.course_id)
  and (select count(*) from course_completions t where t.user_id = a.user_id) >= 5
  and (select avg(r.course_rating) from course_completions r where r.user_id = a.user_id) >= 4
group by a.course_name, b.course_name
order by transition_count desc, first_course, second_course;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-counts'],
      what: 'No error, but the sequences follow the course catalogue, not the learner’s real order.',
      where: 'The next-row rule compares course_id instead of completion_date.',
      why: 'Learners 2 and 5 (and 7 and 8) finished courses in an order different from their ids.',
      diagnose: 'Check one learner by hand: list their courses by date and compare the pairs.',
      fix: 'Find the minimum later completion_date.',
      prevent: '“Chronological” always means ordering by the date or timestamp column.',
    },
    {
      name: 'LEAD in WHERE',
      sql: `select course_name as first_course,
       lead(course_name) over (partition by user_id order by completion_date) as second_course
from course_completions
where lead(course_name) over (partition by user_id order by completion_date) is not null;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'The WHERE clause calls lead(…) over (…).',
      why: 'Window functions are computed after WHERE, so WHERE cannot see their results.',
      diagnose: 'The error names WHERE as the place window functions are not allowed.',
      fix: 'Compute LEAD in a CTE or subquery and filter it in the outer query.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, HAVING, then window functions, then ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Learner 3 rates their courses higher',
      hypothesis: 'Raising learner 3’s three 3-star ratings to 5 makes them a top performer and adds their transitions to the counts.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update course_completions set course_rating = 5 where user_id = 3 and course_rating = 3'],
      why: 'Learner 3 now averages (5+4+5+4+5)/5 = 4.6 with five courses, so SQL Basics → Python Intro reaches 3 and others rise too.',
      conclusion: 'The qualifying rule is checked per learner; one learner crossing it changes many pair counts at once.',
      changesResult: true,
    },
    {
      name: 'Check top performers on b instead of a',
      hypothesis: 'Testing the five-course and 4.0 rules on b.user_id instead of a.user_id gives the same rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.course_name as first_course,
       b.course_name as second_course,
       count(*) as transition_count
from course_completions a
join course_completions b on b.user_id = a.user_id
where b.completion_date = (select min(n.completion_date) from course_completions n
                           where n.user_id = a.user_id and n.completion_date > a.completion_date)
  and (select count(*) from course_completions t where t.user_id = b.user_id) >= 5
  and (select avg(r.course_rating) from course_completions r where r.user_id = b.user_id) >= 4
group by a.course_name, b.course_name
order by transition_count desc, first_course, second_course;`,
      why: 'The join condition makes a.user_id and b.user_id equal on every pair, so the subqueries see the same learner.',
      conclusion: 'After an equality join, either side’s key can drive a correlated lookup.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An online data-skills school wants to recommend a “next course”. It looks at what its best learners took immediately after each course they finished.',
    statement: 'A top performer has finished at least 5 courses with an average rating of at least 4. For each top performer, list their courses in completion order and take every course together with the one finished right after it. Return first_course, second_course and transition_count (how many times that pair occurs across all top performers), ordered by transition_count descending, then first_course and second_course ascending.',
    objective: 'Pair each row with its immediate successor using a self-join and a correlated MIN, and filter learners with correlated aggregates.',
    assumptions: ['A learner finishes at most one course per day, so dates order a learner’s courses strictly.', 'Each course_id has one course_name.', 'The 4.0 threshold is inclusive.'],
    intuition: 'Lay each top learner’s courses on a timeline and draw an arrow from each course to the next one. Then count identical arrows across learners.',
    construction: ['Join the table to itself on user_id.', 'Keep pairs where b’s date is the smallest date after a’s.', 'Keep only learners with ≥ 5 courses and average rating ≥ 4.', 'Group by the two course names and count.', 'Order by count descending, then both names.'],
    processing: 'FROM a JOIN b ON same learner → WHERE b is a’s next completion AND learner qualifies → GROUP BY first and second name → COUNT → SELECT → ORDER BY.',
    complexity: 'The self-join makes up to k² pairs per learner with k courses, each checked by a correlated MIN: roughly O(n · k). The LEAD version is O(n log n).',
    mistakes: ['Counting every later course instead of the next one.', 'Ordering by course_id instead of completion_date.', 'Counting transitions of learners who are not top performers.', 'Filtering LEAD in WHERE.'],
    hints: ['How can you describe “the next course” using MIN?', 'Which learners’ rows should be thrown away, and can you decide that per row?', 'Is Biology → Chemistry the same pair as Chemistry → Biology?'],
    edgeCases: ['Exactly 5 courses and exactly 4.0 average qualifies.', 'Courses finished in a different order from their ids.', 'Tied counts sorted by both names.', 'A learner’s last course starts no pair.', 'No top performers: empty result.'],
    postgresNotes: ['PostgreSQL and MySQL 8 both support LEAD; neither allows window functions in WHERE.', 'AVG of an integer column returns numeric in PostgreSQL, so comparing with 4 is exact.'],
    practice: 'Also show, for each pair, the average number of days between finishing the first course and the second.',
  },
};
