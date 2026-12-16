import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select max(assignment1 + assignment2 + assignment3)
       - min(assignment1 + assignment2 + assignment3) as difference_in_score
from scores;`;

export const classScoreSpread: SqlProblemDef = {
  id: 'class-score-spread',
  title: 'Spread between the best and worst total score',
  catalogueIds: ['lc2989'],
  interpreted: false,
  area: 9,
  concepts: ['aggregating an expression, not a column', 'MAX minus MIN in one row', 'aggregate with no GROUP BY returns one row', 'per-row totals versus per-column extremes'],
  tables: [
    {
      name: 'scores',
      meaning: 'A coding bootcamp cohort’s marks on its three graded assignments, one row per student.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number in the cohort.' },
        { name: 'student_name', type: 'text', meaning: 'The student’s name.' },
        { name: 'assignment1', type: 'integer', meaning: 'Mark out of 100 on the first assignment.' },
        { name: 'assignment2', type: 'integer', meaning: 'Mark out of 100 on the second assignment.' },
        { name: 'assignment3', type: 'integer', meaning: 'Mark out of 100 on the third assignment.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kofi has the best total (275) and Lena the lowest (190), so the spread is 85; the best mark on each assignment comes from different students.',
      rows: {
        scores: [
          [1, 'Ines Moreau', 78, 85, 69],
          [2, 'Kofi Mensah', 92, 88, 95],
          [3, 'Lena Fischer', 55, 71, 64],
          [4, 'Arjun Pillai', 83, 77, 90],
          [5, 'Mei Tanaka', 60, 94, 72],
        ],
      },
    },
    {
      id: 'tied-extremes',
      name: 'Ties at the top and the bottom',
      why: 'Two students share the top total of 240 and two share the bottom total of 180; ties do not change the spread of 60, but mixing columns would give 100.',
      rows: {
        scores: [
          [11, 'Sven Aalto', 80, 70, 90],
          [12, 'Zara Ali', 90, 80, 70],
          [13, 'Noor Hassan', 50, 60, 70],
          [14, 'Pavel Ivanov', 70, 60, 50],
        ],
      },
    },
    {
      id: 'one-student',
      name: 'A cohort of one',
      why: 'With a single student the highest and lowest totals are the same row, so the spread is 0, not NULL and not an error.',
      rows: {
        scores: [[21, 'Maya Lindqvist', 66, 73, 81]],
      },
    },
    {
      id: 'no-students',
      name: 'Empty cohort',
      why: 'With no students MAX and MIN are both NULL, so the single answer row holds NULL rather than disappearing.',
      rows: { scores: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['difference_in_score'],
      rows: [[85]],
    },
    'tied-extremes': {
      columns: ['difference_in_score'],
      rows: [[60]],
    },
    'one-student': {
      columns: ['difference_in_score'],
      rows: [[0]],
    },
    'no-students': {
      columns: ['difference_in_score'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds each student’s three marks into a total and takes the highest of those totals.',
      why: 'The spread runs from the best whole result to the worst, so the totals must be formed before taking the maximum.',
      how: 'Kofi’s 92 + 88 + 95 = 275 is the highest of the five sample totals.',
      alternatives: 'max(assignment1) + max(assignment2) + max(assignment3) would add marks from different students (92 + 94 + 95 = 281).',
      tradeoff: 'Aggregating the row expression keeps each total tied to one student, which is what “total score” means.',
      when: 'Extremes of a value that is computed from several columns of the same row.',
    },
    {
      line: 2,
      what: 'Subtracts the lowest total and names the result difference_in_score.',
      why: 'The question asks how far apart the best and worst totals are, as one number.',
      how: 'Lena’s 55 + 71 + 64 = 190 is the lowest total, so the spread is 275 − 190 = 85.',
      alternatives: 'Two scalar subqueries, (select max(...)) - (select min(...)), compute the same difference in separate scans.',
      tradeoff: 'MAX and MIN in the same SELECT need only one pass over the table.',
      when: 'Range or spread figures: highest minus lowest of some measure.',
    },
    {
      line: 3,
      what: 'Reads every student from the scores table, with no grouping, so all rows form one group.',
      why: 'One overall spread is wanted, so no GROUP BY is needed and exactly one row comes back.',
      how: 'All five sample students feed both MAX and MIN; on an empty table both are NULL and the answer is NULL.',
      alternatives: 'GROUP BY a cohort column, if there were one, would give one spread per cohort instead.',
      tradeoff: 'Without GROUP BY the result is always one row, even for an empty table, which is the documented behaviour.',
      when: 'Whole-table summary figures.',
    },
  ],
  alternatives: [
    {
      name: 'Two scalar subqueries',
      sql: `select (select max(assignment1 + assignment2 + assignment3) from scores)
     - (select min(assignment1 + assignment2 + assignment3) from scores) as difference_in_score;`,
      verdict: 'equivalent',
      explanation: 'Computes the highest and lowest totals in separate subqueries and subtracts them; an empty table still gives NULL.',
      readability: 'Each half reads on its own, but the expression is repeated and there is no FROM in the outer query.',
      performance: 'Two scans instead of one.',
      prefer: 'The reference: one pass, one SELECT.',
    },
    {
      name: 'Best and worst mark per assignment',
      sql: `select (max(assignment1) + max(assignment2) + max(assignment3))
     - (min(assignment1) + min(assignment2) + min(assignment3)) as difference_in_score
from scores;`,
      verdict: 'differs',
      differsOn: ['sample', 'tied-extremes'],
      explanation: 'Takes each assignment’s extreme separately, so the “best total” is stitched together from different students.',
      readability: 'Looks reasonable, which makes the mistake hard to spot.',
      performance: 'The same single pass.',
      prefer: 'The reference: a total belongs to one student.',
    },
  ],
  debugging: [
    {
      name: 'Extremes of each column added up',
      sql: `select max(assignment1) + max(assignment2) + max(assignment3)
       - min(assignment1) - min(assignment2) - min(assignment3) as difference_in_score
from scores;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-extremes'],
      what: 'No error, but the spread is too large: 91 instead of 85 on the sample.',
      where: 'Each MAX and MIN wraps a single column instead of the sum of the three.',
      why: 'The best mark on each assignment comes from different students, so the sum is nobody’s real total.',
      diagnose: 'Compute each student’s total by hand; no student has 281.',
      fix: 'Aggregate the expression assignment1 + assignment2 + assignment3.',
      prevent: 'Build the per-row value first, then aggregate it.',
    },
    {
      name: 'Naming the top student without grouping',
      sql: `select student_name,
       max(assignment1 + assignment2 + assignment3)
       - min(assignment1 + assignment2 + assignment3) as difference_in_score
from scores;`,
      errorPattern: 'column "scores.student_name" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'student_name in the SELECT list next to aggregates.',
      why: 'The whole table is one group, so there is no single student_name to show; MySQL might silently pick one.',
      diagnose: 'The error names student_name and says it must appear in GROUP BY or an aggregate.',
      fix: 'Drop the name, or find the top and bottom students in a separate query.',
      prevent: 'Every SELECT column next to an aggregate must be grouped or aggregated.',
    },
  ],
  experiments: [
    {
      name: 'A late enrolment aces everything',
      hypothesis: 'A student with 100 on all three assignments raises the top total to 300 and the spread to 110.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into scores (student_id, student_name, assignment1, assignment2, assignment3) values (6, 'Rosa Delgado', 100, 100, 100)"],
      changesResult: true,
      why: 'The new total of 300 replaces 275 as the maximum, and the minimum stays 190.',
      conclusion: 'A spread moves only when a new value lands outside the current range.',
    },
    {
      name: 'Everyone gets five bonus marks on assignment 1',
      hypothesis: 'Adding 5 to every student’s first assignment shifts all totals by 5, so the spread stays 85.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update scores set assignment1 = assignment1 + 5'],
      changesResult: false,
      why: 'Both the highest and the lowest totals rise by 5, and their difference is unchanged.',
      conclusion: 'A range ignores a shift applied to everybody; only changes to the relative positions move it.',
    },
  ],
  teaching: {
    scenario: 'A bootcamp instructor wants one number that shows how uneven the cohort is: the gap between the strongest and the weakest overall results.',
    statement: 'Each student’s total is assignment1 + assignment2 + assignment3. Return one value, difference_in_score: the highest total minus the lowest total.',
    objective: 'Aggregate a per-row expression with MAX and MIN in a single SELECT and subtract the results.',
    assumptions: ['Every mark is present (no NULL marks).', 'The answer is one row; an empty table gives NULL.', 'Ties at the top or bottom do not matter, because only the values are used.'],
    intuition: 'Write each student’s total next to their name, circle the largest and the smallest, and subtract.',
    construction: ['Form the total assignment1 + assignment2 + assignment3 per row.', 'Take MAX of the total.', 'Take MIN of the total.', 'Subtract and name the column difference_in_score.'],
    processing: 'FROM scores → (no WHERE, no GROUP BY: one group) → per-row total → MAX and MIN over the group → subtraction → SELECT one row.',
    complexity: 'One pass over the table, O(n) in the number of students, with constant extra memory.',
    mistakes: ['Adding the maximum of each column instead of the maximum of the total.', 'Selecting student_name next to the aggregates.'],
    hints: ['What is Kofi’s total? What is Lena’s?', 'Can you put an expression inside MAX()?', 'Does any single student score 92, 94 and 95?'],
    edgeCases: ['Ties for the highest or lowest total.', 'A single student, giving 0.', 'No students, giving NULL.'],
    postgresNotes: ['MySQL (without ONLY_FULL_GROUP_BY) may accept a bare student_name next to aggregates; PostgreSQL always rejects it.'],
    practice: 'Also return the name of the student with the highest total, keeping ties, in a separate query.',
  },
};
