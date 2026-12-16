import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select case
         when (select count(*) from newyork where score >= 90)
            > (select count(*) from california where score >= 90) then 'New York University'
         when (select count(*) from newyork where score >= 90)
            < (select count(*) from california where score >= 90) then 'California University'
         else 'No Winner'
       end as winner;`;

export const winnerUniversityExcellentCount: SqlProblemDef = {
  id: 'winner-university-excellent-count',
  title: 'Which university has more excellent students',
  catalogueIds: ['lc2072'],
  interpreted: false,
  area: 10,
  concepts: ['scalar subqueries compared inside CASE', 'COUNT(*) of a filtered table', 'a draw as the ELSE branch', 'SELECT without FROM always returns one row'],
  tables: [
    {
      name: 'newyork',
      meaning: 'Students of the New York campus who sat the shared final exam in a scholarship contest.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number at the New York campus.' },
        { name: 'score', type: 'integer', meaning: 'The student’s exam score out of 100.' },
      ],
    },
    {
      name: 'california',
      meaning: 'Students of the California campus who sat the same final exam.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number at the California campus.' },
        { name: 'score', type: 'integer', meaning: 'The student’s exam score out of 100.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Each campus sends four students; California has three scores of 90 or more (91, 97, 90) and New York only two (94, 92), so California wins.',
      rows: {
        newyork: [
          [301, 94],
          [302, 78],
          [303, 92],
          [304, 85],
        ],
        california: [
          [511, 91],
          [512, 97],
          [513, 64],
          [514, 90],
        ],
      },
    },
    {
      id: 'tie-on-ninety',
      name: 'A draw that rests on a score of exactly 90',
      why: 'New York has 90 and 96, California has 93 and 99; with 90 counted as excellent both have two and it is a draw. Reading the rule as above 90 would wrongly hand the win to California.',
      rows: {
        newyork: [
          [21, 90],
          [22, 96],
          [23, 59],
        ],
        california: [
          [41, 93],
          [42, 89],
          [43, 99],
        ],
      },
    },
    {
      id: 'new-york-wins',
      name: 'New York wins, California has nobody excellent',
      why: 'New York has one student at 100 and California’s best is 89, so New York wins with one against zero.',
      rows: {
        newyork: [
          [5, 100],
          [6, 70],
        ],
        california: [
          [8, 89],
          [9, 45],
        ],
      },
    },
    {
      id: 'no-students',
      name: 'No students at either campus',
      why: 'With both tables empty each campus has zero excellent students, so the single answer row says No Winner.',
      rows: { newyork: [], california: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['winner'],
      rows: [['California University']],
    },
    'tie-on-ninety': {
      columns: ['winner'],
      rows: [['No Winner']],
    },
    'new-york-wins': {
      columns: ['winner'],
      rows: [['New York University']],
    },
    'no-students': {
      columns: ['winner'],
      rows: [['No Winner']],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts one CASE expression that will become the only value of the only output row.',
      why: 'The answer is a single label chosen by comparing two counts, which is exactly what CASE does.',
      how: 'There is no FROM, so PostgreSQL evaluates the CASE once and returns one row in every case.',
      alternatives: 'Cross joining two one-row aggregates and writing the CASE over their columns gives the same single row.',
      tradeoff: 'No FROM keeps it short, but Odyssey’s trace cannot draw a SELECT without a table.',
      when: 'Questions whose answer is one verdict built from a few separate numbers.',
    },
    {
      line: 2,
      what: 'Counts New York students who scored 90 or more.',
      why: 'An excellent student is one with a score of at least 90, so 90 itself counts.',
      how: 'In the sample the New York scores 94 and 92 pass, so the count is 2.',
      alternatives: 'count(*) filter (where score >= 90) over the whole table gives the same number.',
      tradeoff: 'A scalar subquery is self-contained and always returns one number, 0 when nothing matches.',
      when: 'Counting a condition in one table to compare with another.',
    },
    {
      line: 3,
      what: 'Checks whether New York’s count is greater than California’s, and if so names New York.',
      why: 'The campus with more excellent students wins outright.',
      how: 'In the sample 2 is not greater than California’s 3, so this branch is skipped.',
      alternatives: 'sign(a - b) with a CASE on -1, 0 and 1 would compute the difference once.',
      tradeoff: 'Repeating the counts is plain to read; PostgreSQL runs each subquery, which is cheap on small tables.',
      when: 'Choosing between three outcomes of a comparison: greater, smaller or equal.',
    },
    {
      line: 4,
      what: 'Recounts New York’s excellent students for the second comparison.',
      why: 'A CASE branch cannot reuse a value from another branch, so the count is written again.',
      how: 'It again gives 2 for the sample’s New York table.',
      alternatives: 'Computing both counts once in a joined row avoids repeating each subquery.',
      tradeoff: 'Repetition costs a little speed and some typing but keeps one flat statement.',
      when: 'Short comparisons where a CTE would add more text than it saves.',
    },
    {
      line: 5,
      what: 'Checks whether New York has fewer excellent students, and if so names California.',
      why: 'If California has more excellent students it is the winner.',
      how: 'In the sample 2 < 3 is true, so the answer is California University.',
      alternatives: 'Swapping the operands and using > is the same test written from California’s side.',
      tradeoff: 'Writing both strict comparisons leaves equality for the ELSE branch, which is the draw.',
      when: 'Any three-way comparison where the equal case has its own label.',
    },
    {
      line: 6,
      what: 'Labels every remaining situation, which can only be equal counts, as No Winner.',
      why: 'A draw has its own answer; without an ELSE the CASE would return NULL.',
      how: 'In the draw case both counts are 2, so neither strict comparison holds and No Winner is returned.',
      alternatives: 'An explicit WHEN a = b branch works too, but then an ELSE is still needed for safety.',
      tradeoff: 'ELSE covers every leftover case, including both tables empty.',
      when: 'Always give a CASE an ELSE when NULL would be a wrong answer.',
    },
    {
      line: 7,
      what: 'Ends the CASE and names the output column winner.',
      why: 'The question asks for one column called winner.',
      how: 'The result is one row with one value, for example California University for the sample.',
      alternatives: 'Any other alias would be the same answer, since Odyssey compares values and not column names.',
      tradeoff: 'A lower-case alias needs no double quotes in PostgreSQL.',
      when: 'Naming every computed column so the result is self-explanatory.',
    },
  ],
  alternatives: [
    {
      name: 'Two one-row aggregates joined',
      sql: `select case
         when ny.excellent > ca.excellent then 'New York University'
         when ny.excellent < ca.excellent then 'California University'
         else 'No Winner'
       end as winner
from (select count(*) filter (where score >= 90) as excellent from newyork) ny
cross join (select count(*) filter (where score >= 90) as excellent from california) ca;`,
      verdict: 'equivalent',
      explanation: 'Each derived table always has exactly one row with its campus’s count, so the cross join is one row and the CASE compares the two columns.',
      readability: 'Each count is written once and has a name.',
      performance: 'Each table is scanned once instead of twice.',
      prefer: 'This when the counts are reused; the reference for the shortest statement.',
    },
    {
      name: 'Above 90 instead of 90 or more',
      sql: `select case
         when (select count(*) from newyork where score > 90)
            > (select count(*) from california where score > 90) then 'New York University'
         when (select count(*) from newyork where score > 90)
            < (select count(*) from california where score > 90) then 'California University'
         else 'No Winner'
       end as winner;`,
      verdict: 'differs',
      differsOn: ['sample', 'tie-on-ninety'],
      explanation: 'A score of exactly 90 no longer counts, which changes the counts on both cases that contain a 90.',
      readability: 'Only one character differs, which makes the bug hard to spot.',
      performance: 'The same.',
      prefer: 'The reference: the rule says 90 or more.',
    },
  ],
  debugging: [
    {
      name: 'CASE without the draw',
      sql: `select case
         when (select count(*) from newyork where score >= 90)
            > (select count(*) from california where score >= 90) then 'New York University'
         when (select count(*) from newyork where score >= 90)
            < (select count(*) from california where score >= 90) then 'California University'
       end as winner;`,
      errorPattern: null,
      differsOn: ['tie-on-ninety', 'no-students'],
      what: 'No error, but a draw returns NULL instead of No Winner.',
      where: 'The CASE has no ELSE branch.',
      why: 'A CASE that matches no WHEN returns NULL.',
      diagnose: 'Test with equal counts, including two empty tables.',
      fix: "Add `else 'No Winner'`.",
      prevent: 'For every CASE ask what happens when no WHEN matches.',
    },
    {
      name: 'Labels in double quotes',
      sql: `select case
         when (select count(*) from newyork where score >= 90)
            > (select count(*) from california where score >= 90) then "New York University"
         when (select count(*) from newyork where score >= 90)
            < (select count(*) from california where score >= 90) then "California University"
         else "No Winner"
       end as winner;`,
      errorPattern: 'column "New York University" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The labels written as "New York University".',
      why: 'MySQL often accepts double quotes for strings; in PostgreSQL double quotes name a column, and there is no column with that name.',
      diagnose: 'The error says a column with the text of your label does not exist.',
      fix: "Use single quotes: 'New York University'.",
      prevent: 'Single quotes for text values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'A New York student improves',
      hypothesis: 'Raising New York student 302 from 78 to 90 makes the counts 3 and 3, a draw.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update newyork set score = 90 where student_id = 302'],
      why: 'New York now has 94, 90 and 92 at or above 90, matching California’s three.',
      conclusion: 'Equal counts fall through both strict comparisons to the ELSE branch.',
      changesResult: true,
    },
    {
      name: 'Show the two counts',
      hypothesis: 'Selecting the two counts side by side shows the numbers the CASE compares.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select (select count(*) from newyork where score >= 90) as new_york_excellent,
       (select count(*) from california where score >= 90) as california_excellent;`,
      why: 'The sample gives 2 for New York and 3 for California.',
      conclusion: 'The verdict is only a label on top of two counts; checking the counts first makes the CASE easy to trust.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'Two campuses of a university compete for a scholarship fund: the campus with more students scoring 90 or more on a shared exam wins it.',
    statement: 'newyork and california each list students and their scores; both campuses have the same number of students. A student with a score of 90 or more is excellent. Return one row with one column, winner: New York University, California University, or No Winner when the counts are equal.',
    objective: 'Compare two counts from two separate tables and turn the comparison into one of three labels with CASE.',
    assumptions: ['Excellent means score >= 90, so a score of exactly 90 counts.', 'Equal counts, including zero against zero, mean No Winner.'],
    intuition: 'Count the excellent students on each campus, then a three-way comparison decides the label.',
    construction: ['Count New York scores of 90 or more.', 'Count California scores of 90 or more.', 'Compare with two strict WHEN branches.', 'Use ELSE for the draw.'],
    processing: 'With no FROM, the SELECT list is evaluated once: each scalar subquery counts its table, the CASE compares them, and one row is returned.',
    complexity: 'Each subquery scans its table; the reference scans each table twice, O(n) overall.',
    mistakes: ['Using > 90 instead of >= 90.', 'Forgetting the ELSE, which returns NULL on a draw.', 'Writing the labels in double quotes.'],
    hints: ['How many excellent students does each campus have in the sample?', 'What does a CASE return when no branch matches?', 'Does a score of exactly 90 count?'],
    edgeCases: ['A score of exactly 90.', 'Equal counts: No Winner.', 'No excellent students on either side: No Winner.', 'Empty tables: still one row.'],
    postgresNotes: ['The source names the tables NewYork and California; PostgreSQL folds unquoted names to lower case, so Odyssey uses newyork and california.', 'MySQL may read "text" as a string; PostgreSQL reads it as a column name.'],
    practice: 'Also return the two counts and the margin of victory in the same single row.',
  },
};
