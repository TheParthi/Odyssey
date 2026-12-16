import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.student_id, f.subject, f.score as first_score, l.score as latest_score
from scores f
join scores l on l.student_id = f.student_id and l.subject = f.subject
where f.exam_date = (select min(x.exam_date) from scores x where x.student_id = f.student_id and x.subject = f.subject)
  and l.exam_date = (select max(y.exam_date) from scores y where y.student_id = f.student_id and y.subject = f.subject)
  and l.score > f.score
order by f.student_id, f.subject;`;

export const improvedStudents: SqlProblemDef = {
  id: 'improved-students',
  title: 'Students whose latest score beats their first',
  catalogueIds: ['lc3421'],
  interpreted: false,
  area: 14,
  concepts: ['first and latest row per group with MIN/MAX subqueries', 'a self-join pairing two rows of one group', 'a single exam pairs with itself and drops out', 'ROW_NUMBER as the window version'],
  tables: [
    {
      name: 'scores',
      meaning: 'Results of a tutoring centre’s practice exams. A student sits each subject at most once per day.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'subject', type: 'text', primaryKey: true, meaning: 'Subject of the exam.' },
        { name: 'score', type: 'integer', meaning: 'Score out of 100.' },
        { name: 'exam_date', type: 'date', primaryKey: true, meaning: 'Day the exam was taken.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Student 1 goes from 58 to 74 in Physics and is listed; in Chemistry they fall from 80 to 71. Student 2 rises in Biology from 62 to 90 even though the middle exam was worse.',
      rows: {
        scores: [
          [1, 'Physics', 58, '2024-01-10'],
          [1, 'Physics', 74, '2024-03-12'],
          [1, 'Chemistry', 80, '2024-01-11'],
          [1, 'Chemistry', 71, '2024-03-20'],
          [2, 'Biology', 62, '2024-01-05'],
          [2, 'Biology', 55, '2024-02-05'],
          [2, 'Biology', 90, '2024-04-05'],
        ],
      },
    },
    {
      id: 'not-enough',
      name: 'One exam, or no change',
      why: 'Student 3 sat Maths only once, so there is nothing to compare; student 4 scored 70 both times, which is not an improvement. Only student 5, whose rows are stored newest first, qualifies.',
      rows: {
        scores: [
          [3, 'Maths', 95, '2024-05-01'],
          [4, 'History', 70, '2024-01-15'],
          [4, 'History', 70, '2024-06-15'],
          [5, 'Maths', 81, '2024-06-02'],
          [5, 'Maths', 40, '2024-01-02'],
        ],
      },
    },
    {
      id: 'nobody-improved',
      name: 'Nobody improved',
      why: 'Every latest score is lower than or equal to the first, so the answer is empty.',
      rows: {
        scores: [
          [6, 'Art', 88, '2024-02-01'],
          [6, 'Art', 61, '2024-05-01'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id', 'subject', 'first_score', 'latest_score'],
      rows: [[1, 'Physics', 58, 74], [2, 'Biology', 62, 90]],
    },
    'not-enough': {
      columns: ['student_id', 'subject', 'first_score', 'latest_score'],
      rows: [[5, 'Maths', 40, 81]],
    },
    'nobody-improved': {
      columns: ['student_id', 'subject', 'first_score', 'latest_score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the student, the subject, and the first and latest scores.',
      why: 'The question asks for both scores so the improvement can be seen.',
      how: '`f` is the row of the first exam and `l` the row of the latest one.',
      alternatives: 'Adding l.score - f.score would show the size of the gain.',
      tradeoff: 'Only the two scores were asked for.',
      when: 'Before-and-after comparisons per group.',
    },
    {
      line: 2,
      what: 'Reads every exam result, calling this copy `f` for “first”.',
      why: 'One copy of the table will provide the earliest exam of each pair.',
      how: 'Seven results in the sample.',
      alternatives: 'A grouped subquery of earliest dates, joined back, does the same.',
      tradeoff: 'Two copies of one table make the pairing explicit.',
      when: 'Comparing two rows of the same group.',
    },
    {
      line: 3,
      what: 'Pairs each result with every result of the same student and subject, calling it `l` for “latest”.',
      why: 'The first and latest scores live in different rows; the join puts them side by side.',
      how: 'Student 2’s three Biology rows pair up 3 × 3 = 9 ways; WHERE keeps the one first–latest pair.',
      alternatives: 'Two correlated subqueries in SELECT could fetch both scores without a join.',
      tradeoff: 'The join keeps both scores as ordinary columns that WHERE can compare.',
      when: 'Self-joins on a shared group key.',
    },
    {
      line: 4,
      what: 'Keeps pairs whose `f` row is the student’s earliest exam in that subject.',
      why: 'first_score must come from the first exam date.',
      how: 'The subquery finds the minimum exam_date for that student and subject; Biology’s is 5 January.',
      alternatives: 'not exists (an earlier exam) states the same thing.',
      tradeoff: 'MIN reads directly as “the earliest”.',
      when: 'Picking the first row of each group.',
    },
    {
      line: 5,
      what: 'Keeps pairs whose `l` row is the latest exam in that subject.',
      why: 'latest_score must come from the most recent exam date.',
      how: 'Biology’s latest date is 5 April with 90; the dip on 5 February is ignored.',
      alternatives: 'not exists (a later exam) states the same thing.',
      tradeoff: 'MAX reads directly as “the latest”.',
      when: 'Picking the last row of each group.',
    },
    {
      line: 6,
      what: 'Keeps the pair only if the latest score is higher than the first.',
      why: 'Only improvements are reported; equal or lower scores are not.',
      how: 'With a single exam the first and latest rows are the same row, so score > score is false and it drops out.',
      alternatives: 'Requiring count(*) >= 2 separately would be redundant here.',
      tradeoff: 'Strict > handles both “no change” and “only one exam”.',
      when: 'Filtering to improvements.',
    },
    {
      line: 7,
      what: 'Orders by student, then subject, and ends the statement.',
      why: 'The result must be ordered by student_id and then subject.',
      how: 'Subjects sort alphabetically within each student.',
      alternatives: 'Ordering by the gain would show the biggest improvers first.',
      tradeoff: 'The requested order is fixed.',
      when: 'Per-student, per-subject reports.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER from both ends',
      sql: `select student_id, subject,
       max(score) filter (where from_start = 1) as first_score,
       max(score) filter (where from_end = 1) as latest_score
from (
  select student_id, subject, score,
         row_number() over (partition by student_id, subject order by exam_date) as from_start,
         row_number() over (partition by student_id, subject order by exam_date desc) as from_end
  from scores
) numbered
group by student_id, subject
having max(score) filter (where from_end = 1) > max(score) filter (where from_start = 1)
order by student_id, subject;`,
      verdict: 'equivalent',
      explanation: 'Numbering each group from both ends marks the first and latest exams; the outer query picks their scores and keeps improvements.',
      readability: 'Longer, but each step is a standard pattern.',
      performance: 'Two sorts per group instead of two subqueries per row pair.',
      prefer: 'This on large tables; the reference is the one Odyssey can trace.',
    },
    {
      name: 'Lowest and highest score',
      sql: `select student_id, subject, min(score) as first_score, max(score) as latest_score
from scores
group by student_id, subject
having max(score) > min(score)
order by student_id, subject;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-improved'],
      explanation: 'Uses the lowest and highest scores instead of the first and latest, so a student who got worse is still listed.',
      readability: 'Short and tempting.',
      performance: 'Fast.',
      prefer: 'The reference: order in time matters, not size.',
    },
  ],
  debugging: [
    {
      name: 'Dates compared across subjects',
      sql: `select f.student_id, f.subject, f.score as first_score, l.score as latest_score
from scores f
join scores l on l.student_id = f.student_id and l.subject = f.subject
where f.exam_date = (select min(x.exam_date) from scores x where x.student_id = f.student_id)
  and l.exam_date = (select max(y.exam_date) from scores y where y.student_id = f.student_id)
  and l.score > f.score
order by f.student_id, f.subject;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; student 1’s Physics improvement disappears.',
      where: 'The subqueries match on student only, not on subject.',
      why: 'Student 1’s latest exam in any subject is Chemistry on 20 March, so no Physics row has that date and Physics drops out; the subjects get mixed up.',
      diagnose: 'Run a subquery for one student and see that it ignores the subject.',
      fix: 'Correlate on both student_id and subject.',
      prevent: 'A group is defined by every column of its key.',
    },
    {
      name: 'Filtering window results in WHERE',
      sql: `select distinct student_id, subject,
       first_value(score) over (partition by student_id, subject order by exam_date) as first_score,
       last_value(score) over (partition by student_id, subject order by exam_date) as latest_score
from scores
where latest_score > first_score;`,
      errorPattern: 'column "latest_score" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`where latest_score > first_score`.',
      why: 'WHERE runs before SELECT, so the aliases do not exist yet — and window results can never be filtered in WHERE.',
      diagnose: 'A “column does not exist” error naming a SELECT alias.',
      fix: 'Compute the windows in a subquery and filter outside it.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, SELECT (windows), ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Student 1 retakes Chemistry and does well',
      hypothesis: 'A third Chemistry exam scoring 92 makes Chemistry an improvement: 80 → 92.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into scores (student_id, subject, score, exam_date) values (1, 'Chemistry', 92, '2024-04-30')"],
      why: 'The latest Chemistry exam is now 30 April with 92, which beats the first, 80.',
      conclusion: 'Only the first and latest exams matter, not the ones in between.',
      changesResult: true,
    },
    {
      name: 'Show every first–latest pair',
      hypothesis: 'Dropping the improvement test shows all pairs, including the ones that got worse.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.student_id, f.subject, f.score as first_score, l.score as latest_score
from scores f
join scores l on l.student_id = f.student_id and l.subject = f.subject
where f.exam_date = (select min(x.exam_date) from scores x where x.student_id = f.student_id and x.subject = f.subject)
  and l.exam_date = (select max(y.exam_date) from scores y where y.student_id = f.student_id and y.subject = f.subject)
order by f.student_id, f.subject;`,
      why: 'Chemistry appears with 80 → 71; the improvement test is what removes it.',
      conclusion: 'Build the pairs first, then filter them.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A tutoring centre wants to celebrate students whose most recent practice exam in a subject beats their very first one.',
    statement: 'Return student_id, subject, first_score (score on the earliest exam date) and latest_score (score on the latest exam date) for every student and subject with exams on at least two dates where latest_score is higher than first_score. Order by student_id, then subject.',
    objective: 'Find the first and last row of each group and compare them in one row.',
    assumptions: ['One exam per student, subject and day.', 'Scores are whole numbers from 0 to 100.'],
    intuition: 'Pair each student–subject’s earliest exam with its latest exam and keep the pair when the score went up.',
    construction: ['Self-join scores on student and subject.', 'Keep f at the earliest date and l at the latest date.', 'Keep l.score > f.score.', 'Order by student and subject.'],
    processing: 'FROM scores f JOIN scores l → WHERE f is first, l is latest, l.score > f.score → SELECT → ORDER BY.',
    complexity: 'The self-join pairs up to k² rows per group, with a subquery per pair: fine for small groups; the window version is O(n log n).',
    mistakes: ['Using lowest and highest scores instead of first and latest.', 'Correlating on student only.', 'Filtering on window results in WHERE.'],
    hints: ['Which exam is “first”?', 'What happens when a subject was taken only once?', 'Does the middle exam matter?'],
    edgeCases: ['A single exam.', 'Equal first and latest scores.', 'A dip in the middle.', 'Nobody improved: empty.'],
    postgresNotes: ['The ROW_NUMBER and FILTER version needs MySQL 8 for windows and CASE instead of FILTER.'],
    practice: 'Also return how many exams each listed student took in that subject.',
  },
};
