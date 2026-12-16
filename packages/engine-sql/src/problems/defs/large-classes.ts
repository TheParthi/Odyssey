import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select course
from enrolments
group by course
having count(distinct student) >= 5
order by course;`;

export const largeClasses: SqlProblemDef = {
  id: 'large-classes',
  title: 'Large classes',
  catalogueIds: ['tuf21', 'lc596'],
  interpreted: true,
  area: 10,
  concepts: ['HAVING', 'COUNT(DISTINCT)', 'duplicate enrolment rows', 'WHERE vs HAVING'],
  tables: [
    {
      name: 'enrolments',
      meaning: 'One row per sign-up for a course at an evening college. A student who signs up twice appears twice.',
      columns: [
        { name: 'student', type: 'text', meaning: 'The student’s name.' },
        { name: 'course', type: 'text', meaning: 'The course they signed up for.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Pottery has five different students; Welding has five rows but one student signed up twice, so only four people.',
      rows: {
        enrolments: [
          ['Asha', 'Pottery'],
          ['Ben', 'Pottery'],
          ['Chen', 'Pottery'],
          ['Dev', 'Pottery'],
          ['Ela', 'Pottery'],
          ['Asha', 'Welding'],
          ['Ben', 'Welding'],
          ['Ben', 'Welding'],
          ['Chen', 'Welding'],
          ['Dev', 'Welding'],
          ['Ela', 'Italian'],
        ],
      },
    },
    {
      id: 'exactly-five',
      name: 'Exactly five, and six',
      why: '“At least five” includes five: Guitar with exactly five students qualifies, and so does Yoga with six.',
      rows: {
        enrolments: [
          ['Asha', 'Guitar'],
          ['Ben', 'Guitar'],
          ['Chen', 'Guitar'],
          ['Dev', 'Guitar'],
          ['Ela', 'Guitar'],
          ['Asha', 'Yoga'],
          ['Ben', 'Yoga'],
          ['Chen', 'Yoga'],
          ['Dev', 'Yoga'],
          ['Ela', 'Yoga'],
          ['Farah', 'Yoga'],
        ],
      },
    },
    {
      id: 'small-only',
      name: 'Only small classes',
      why: 'No course reaches five students, so the answer is empty.',
      rows: {
        enrolments: [
          ['Asha', 'Chess'],
          ['Ben', 'Chess'],
          ['Chen', 'Origami'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['course'], rows: [['Pottery']] },
    'exactly-five': { columns: ['course'], rows: [['Guitar'], ['Yoga']] },
    'small-only': { columns: ['course'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each large course.',
      why: 'The question asks which courses are large.',
      how: 'After grouping there is one row per course, so `course` has one value per output row.',
      alternatives: 'Also return `count(distinct student) as students` so the size is visible.',
      tradeoff: 'The extra column helps a reader check the result; the plain list matches the question exactly.',
      when: 'Listing the groups that pass a size rule.',
    },
    {
      line: 2,
      what: 'Reads every enrolment row, duplicates included.',
      why: 'Each row is a sign-up; together they say who is in which course.',
      how: 'All rows go to GROUP BY — including Ben’s second Welding row, which must not count as a second student.',
      alternatives: 'A students table and a courses table with a link table would prevent duplicate sign-ups with a unique key.',
      tradeoff: 'A unique constraint fixes duplicates at the source; the query cannot fix the data, only count it correctly.',
      when: 'Reading an event log where the same event can be recorded twice.',
    },
    {
      line: 3,
      what: 'Makes one group per course.',
      why: 'Class size is a property of a course, computed over its rows.',
      how: 'The sample becomes three groups: Pottery with 5 rows, Welding with 5 and Italian with 1.',
      alternatives: 'There is no single-table way to size each course without grouping.',
      tradeoff: 'Grouping is the natural shape for “per course”.',
      when: 'Per-group sizes and totals.',
    },
    {
      line: 4,
      what: 'Keeps courses with at least five DIFFERENT students.',
      why: 'A student signed up twice is still one student in the class.',
      how: 'HAVING is checked once per group after grouping. Welding has 5 rows but 4 distinct students, so it fails; Pottery has 5 distinct students and passes.',
      alternatives: '`having count(*) >= 5` counts sign-ups instead of people and lets Welding through.',
      tradeoff: 'COUNT(DISTINCT) is correct even with duplicates; COUNT(*) is correct only if duplicates are impossible.',
      when: 'Any threshold on the number of distinct members of a group.',
    },
    {
      line: 5,
      what: 'Sorts the large courses by name and ends the statement.',
      why: 'Gives a stable, alphabetical list.',
      how: 'Applied to the surviving groups.',
      alternatives: 'Sort by size, largest first, if the size is returned.',
      tradeoff: 'Alphabetical is easiest to scan; by size is a ranking.',
      when: 'Any list of names a person reads or searches.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT(*) in HAVING',
      sql: `select course
from enrolments
group by course
having count(*) >= 5
order by course;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Counts sign-ups, so Welding’s duplicate row lifts it to 5 and it is reported. The other datasets have no duplicate rows, so they agree.',
      readability: 'Simpler — and wrong whenever the data has duplicates.',
      performance: 'Slightly cheaper, for a different answer.',
      prefer: 'The reference.',
    },
    {
      name: 'De-duplicate first with DISTINCT',
      sql: `select course
from (select distinct student, course from enrolments) as people
group by course
having count(*) >= 5
order by course;`,
      verdict: 'equivalent',
      explanation: 'The inner query removes duplicate sign-ups; after that, counting rows counts people.',
      readability: 'Shows the duplicate problem explicitly.',
      performance: 'An extra de-duplication step before grouping; plan both to compare.',
      prefer: 'The reference is shorter. Subqueries are outside the first-release curriculum.',
    },
  ],
  debugging: [
    {
      name: 'Aggregate in WHERE',
      sql: `select course
from enrolments
where count(distinct student) >= 5
group by course;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE — at `count(…)`.',
      why: 'WHERE runs on single rows before grouping; there is no group yet to count.',
      diagnose: 'An aggregate in an error about WHERE: the condition belongs to groups.',
      fix: 'Move it to HAVING.',
      prevent: 'Row conditions in WHERE, group conditions in HAVING.',
    },
    {
      name: 'Strictly more than five',
      sql: `select course
from enrolments
group by course
having count(distinct student) > 5
order by course;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-five'],
      what: 'No error; courses with exactly five students go missing.',
      where: 'HAVING: `> 5`.',
      why: '“At least five” includes five.',
      diagnose: 'Test a group whose size is exactly the threshold.',
      fix: 'Use `>= 5`.',
      prevent: 'Translate “at least” to `>=` and “more than” to `>`.',
    },
  ],
  experiments: [
    {
      name: 'Sign-ups or students?',
      hypothesis: 'COUNT(*) and COUNT(DISTINCT student) disagree only for courses with duplicate sign-ups.',
      caseId: 'sample',
      before: `select course, count(*) as signups
from enrolments
group by course
order by course;`,
      after: `select course, count(*) as signups, count(distinct student) as students
from enrolments
group by course
order by course;`,
      why: 'Welding shows 5 sign-ups and 4 students; the other courses show the same number twice.',
      conclusion: 'Duplicates inflate COUNT(*) and leave COUNT(DISTINCT) alone.',
      changesResult: true,
    },
    {
      name: 'One more student for Welding',
      hypothesis: 'A fifth different student makes Welding a large class.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into enrolments (student, course) values (\'Farah\', \'Welding\')'],
      why: 'Welding now has five distinct students.',
      conclusion: 'Only a new person counts; another duplicate of Ben would not.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An evening college needs a bigger room for every course that has five or more students.',
    statement: 'Return every course with at least five different students, sorted by name. A student who signed up for the same course twice counts once.',
    objective: 'Filter groups with HAVING, and count distinct members when the data contains duplicate rows.',
    assumptions: ['A student is identified by name.', 'Neither column is NULL.'],
    intuition: 'Size each course by the people in it, not by the rows that mention it, then keep the big ones.',
    construction: ['Group by course.', 'Count students per group — check Welding by hand.', 'Use COUNT(DISTINCT student).', 'Keep groups with HAVING … >= 5.', 'Sort.'],
    processing: 'Logically: FROM enrolments → GROUP BY course → HAVING keeps groups with at least five distinct students → SELECT course → ORDER BY course.',
    complexity: 'One grouping pass with per-group de-duplication: roughly O(n log n).',
    mistakes: ['COUNT(*) on data with duplicates.', 'Putting the count in WHERE.', 'Using `> 5`.'],
    hints: ['Look at Welding’s rows: how many people are there?', 'Which clause can test a group’s size?', 'Does five count as at least five?'],
    edgeCases: ['Duplicate sign-ups count once.', 'Exactly five qualifies.', 'No large class: empty result.'],
    practice: 'List every student who signed up for the same course more than once, with how many times.',
  },
};
