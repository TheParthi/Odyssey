import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.student_id, s.student_name
from student s
where exists (select 1 from exam e where e.student_id = s.student_id)
  and not exists (
    select 1 from exam e
    where e.student_id = s.student_id
      and (e.score = (select max(x.score) from exam x where x.exam_id = e.exam_id)
        or e.score = (select min(y.score) from exam y where y.exam_id = e.exam_id))
  )
order by s.student_id;`;

export const quietExamStudents: SqlProblemDef = {
  id: 'quiet-exam-students',
  title: 'Students who were never top or bottom of an exam',
  catalogueIds: ['lc1412'],
  interpreted: false,
  area: 14,
  concepts: ['NOT EXISTS over a student’s exams', 'per-exam MAX and MIN with correlated subqueries', 'ties count as top or bottom', 'RANK as the window version'],
  tables: [
    {
      name: 'student',
      meaning: 'Students registered at a coaching institute.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'student_name', type: 'text', meaning: 'Student’s name.' },
      ],
    },
    {
      name: 'exam',
      meaning: 'Mock-test results: one row per student per mock test they sat.',
      columns: [
        { name: 'exam_id', type: 'integer', primaryKey: true, meaning: 'Mock test number.' },
        { name: 'student_id', type: 'integer', primaryKey: true, references: 'student.student_id', meaning: 'Student who sat the test.' },
        { name: 'score', type: 'integer', meaning: 'Marks scored, out of 100.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Aditi and Gaurav are never highest or lowest in any test they sat. Bhavesh is top of test 10, Chitra is bottom of test 10, Dev is bottom of test 20, Esha is top of test 30, and Farhan sat no test at all.',
      rows: {
        student: [
          [1, 'Aditi'],
          [2, 'Bhavesh'],
          [3, 'Chitra'],
          [4, 'Dev'],
          [5, 'Esha'],
          [6, 'Farhan'],
          [7, 'Gaurav'],
        ],
        exam: [
          [10, 1, 72],
          [10, 2, 88],
          [10, 3, 65],
          [10, 4, 79],
          [10, 7, 70],
          [20, 1, 81],
          [20, 2, 76],
          [20, 3, 90],
          [20, 4, 68],
          [30, 1, 60],
          [30, 2, 55],
          [30, 5, 92],
        ],
      },
    },
    {
      id: 'ties-and-solo',
      name: 'Shared top marks and a test with one student',
      why: 'Hari and Indu share the top mark of test 40, so neither is quiet. Kiran sat test 50 alone and is both top and bottom. In test 60 everyone scored 50, so all three are top and bottom. Only Jaya is quiet; Pranav sat nothing.',
      rows: {
        student: [
          [11, 'Hari'],
          [12, 'Indu'],
          [13, 'Jaya'],
          [14, 'Kumar'],
          [15, 'Kiran'],
          [16, 'Latha'],
          [17, 'Mohan'],
          [18, 'Neha'],
          [19, 'Pranav'],
        ],
        exam: [
          [40, 11, 95],
          [40, 12, 95],
          [40, 13, 80],
          [40, 14, 60],
          [50, 15, 77],
          [60, 16, 50],
          [60, 17, 50],
          [60, 18, 50],
        ],
      },
    },
    {
      id: 'nobody-quiet',
      name: 'Two-student test',
      why: 'With only two students in the test one is top and the other bottom, and the third student sat nothing, so nobody is quiet and the answer is empty.',
      rows: {
        student: [
          [21, 'Ritu'],
          [22, 'Sameer'],
          [23, 'Tara'],
        ],
        exam: [
          [70, 21, 64],
          [70, 22, 83],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id', 'student_name'],
      rows: [[1, 'Aditi'], [7, 'Gaurav']],
    },
    'ties-and-solo': {
      columns: ['student_id', 'student_name'],
      rows: [[13, 'Jaya']],
    },
    'nobody-quiet': {
      columns: ['student_id', 'student_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number and name of each quiet student.',
      why: 'The question asks for exactly these two columns from the student table.',
      how: 'In the sample the rows returned are 1 Aditi and 7 Gaurav.',
      alternatives: 'Joining exam here would repeat a student once per test; the subqueries keep one row per student.',
      tradeoff: 'Filtering with EXISTS keeps the outer query to one row per student without needing DISTINCT.',
      when: 'Whenever the answer is a list of people tested against their own detail rows.',
    },
    {
      line: 2,
      what: 'Reads every registered student, calling the table s.',
      why: 'Each student is judged once, against all of their own test rows.',
      how: 'Seven students in the sample, including Farhan, who sat nothing.',
      alternatives: 'Starting from exam would need GROUP BY student to get one row per student.',
      tradeoff: 'Starting from the people table makes the two EXISTS tests read naturally.',
      when: 'Questions of the form “students who … in all of their …”.',
    },
    {
      line: 3,
      what: 'Keeps only students who sat at least one test.',
      why: 'A student with no tests was never top or bottom, but the question excludes them explicitly.',
      how: 'Farhan (6) has no exam row, so this test removes him before the quiet check.',
      alternatives: 'An inner join to exam with DISTINCT would also drop students with no tests.',
      tradeoff: 'Without this line the NOT EXISTS below would be vacuously true for Farhan and wrongly list him.',
      when: 'Every “for all” condition: add an explicit “at least one” test when empty groups must not pass.',
    },
    {
      line: 4,
      what: 'Starts the test that no test of this student was an extreme score.',
      why: 'Being quiet means the set of the student’s extreme results is empty.',
      how: 'For Aditi the subquery below finds nothing, so NOT EXISTS is true and she stays.',
      alternatives: 'Counting extremes with a CASE and HAVING sum(...) = 0 expresses the same thing with GROUP BY.',
      tradeoff: 'NOT EXISTS stops at the first extreme it finds; counting visits every row.',
      when: '“Never” conditions over a person’s detail rows.',
    },
    {
      line: 5,
      what: 'Looks through the exam rows, calling each one e.',
      why: 'Each of the student’s test results is checked separately against its own test.',
      how: 'For Dev these are tests 10 (79) and 20 (68).',
      alternatives: 'The alias could be anything; e is reused here because the earlier e was in a separate subquery.',
      tradeoff: 'Short aliases keep the nested subqueries on one line each.',
      when: 'Inside any correlated subquery.',
    },
    {
      line: 6,
      what: 'Only this student’s own test rows are considered.',
      why: 'The correlation with the outer s makes the subquery run per student.',
      how: 'When the outer row is Dev (4), only rows with student_id 4 are examined.',
      alternatives: 'A join on student_id in a grouped query does the same pairing.',
      tradeoff: 'Correlation is easy to read; PostgreSQL may run it as a semi-join anyway.',
      when: 'Every correlated EXISTS that checks a person’s own rows.',
    },
    {
      line: 7,
      what: 'Flags the row if its score equals the highest score of that test.',
      why: 'Scoring the maximum of any test, even shared with someone else, disqualifies the student.',
      how: 'Bhavesh’s 88 in test 10 equals that test’s maximum of 88, so he is flagged.',
      alternatives: 'rank() over (partition by exam_id order by score desc) = 1 marks the same rows, ties included.',
      tradeoff: 'MAX in a subquery treats ties as top automatically; ROW_NUMBER would not.',
      when: 'Comparing a row with an aggregate of its own group without a window function.',
    },
    {
      line: 8,
      what: 'Flags the row if its score equals the lowest score of that test.',
      why: 'Scoring the minimum of any test also disqualifies the student.',
      how: 'Dev’s 68 equals the minimum of test 20, so he is flagged even though his 79 in test 10 was in the middle.',
      alternatives: 'rank() over (partition by exam_id order by score) = 1 marks the same rows.',
      tradeoff: 'The OR inside brackets keeps both tests tied to the same exam row.',
      when: 'Any “neither the best nor the worst” condition.',
    },
    {
      line: 10,
      what: 'Lists the quiet students by number.',
      why: 'The question asks for ascending student_id.',
      how: 'Aditi (1) comes before Gaurav (7).',
      alternatives: 'Ordering by name would be friendlier but is not what was asked.',
      tradeoff: 'student_id is the key, so the order is fully determined.',
      when: 'Any list of people keyed by a numeric id.',
    },
  ],
  alternatives: [
    {
      name: 'RANK in both directions',
      sql: `select s.student_id, s.student_name
from student s
where s.student_id in (
  select r.student_id
  from (
    select e.student_id,
           rank() over (partition by e.exam_id order by e.score desc) as from_top,
           rank() over (partition by e.exam_id order by e.score) as from_bottom
    from exam e
  ) r
  group by r.student_id
  having min(r.from_top) > 1 and min(r.from_bottom) > 1
)
order by s.student_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every tied top score rank 1 and every tied bottom score rank 1. A student is quiet when neither rank is ever 1; only students with exam rows reach the GROUP BY.',
      readability: 'Common in interview answers; the HAVING line states the rule compactly.',
      performance: 'Two sorts per test instead of repeated MAX/MIN lookups, which is better on large tables.',
      prefer: 'This on big data; the reference when you want the logic visible step by step.',
    },
    {
      name: 'ROW_NUMBER instead of RANK',
      sql: `select s.student_id, s.student_name
from student s
where s.student_id in (
  select r.student_id
  from (
    select e.student_id,
           row_number() over (partition by e.exam_id order by e.score desc, e.student_id) as from_top,
           row_number() over (partition by e.exam_id order by e.score, e.student_id) as from_bottom
    from exam e
  ) r
  group by r.student_id
  having min(r.from_top) > 1 and min(r.from_bottom) > 1
)
order by s.student_id;`,
      verdict: 'differs',
      differsOn: ['ties-and-solo'],
      explanation: 'ROW_NUMBER gives only one of two tied students the number 1, so the other tied student is wrongly called quiet.',
      readability: 'Looks almost identical to the RANK version, which is why the bug is easy to miss.',
      performance: 'The same as RANK.',
      prefer: 'Never for this question: ties must count as top or bottom.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting “took at least one exam”',
      sql: `select s.student_id, s.student_name
from student s
where not exists (
    select 1 from exam e
    where e.student_id = s.student_id
      and (e.score = (select max(x.score) from exam x where x.exam_id = e.exam_id)
        or e.score = (select min(y.score) from exam y where y.exam_id = e.exam_id))
  )
order by s.student_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-solo', 'nobody-quiet'],
      what: 'No error, but students who sat no tests are listed as quiet.',
      where: 'The EXISTS test for at least one exam is missing.',
      why: 'NOT EXISTS over an empty set is true, so a student with no rows passes the “never extreme” test.',
      diagnose: 'Farhan, Pranav and Tara appear even though they have no exam rows.',
      fix: 'Add exists (select 1 from exam e where e.student_id = s.student_id).',
      prevent: 'Every “for all” rule needs a guard for the empty case.',
    },
    {
      name: 'RANK in WHERE',
      sql: `select e.student_id
from exam e
where rank() over (partition by e.exam_id order by e.score desc) > 1;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'The window function is used in the WHERE clause.',
      why: 'WHERE runs before window functions are computed, so their values do not exist yet.',
      diagnose: 'The error says window functions are not allowed in WHERE.',
      fix: 'Compute the rank in a subquery or CTE and filter on it outside.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Aditi tops test 30',
      hypothesis: 'Raising Aditi’s test-30 score to 95 makes her the highest of that test, so she stops being quiet, and Esha (92) is no longer the top of test 30.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update exam set score = 95 where exam_id = 30 and student_id = 1'],
      changesResult: true,
      why: '95 is now the maximum of test 30, so the NOT EXISTS finds an extreme row for Aditi. Esha sat only test 30 and is now in the middle of it, so she becomes quiet.',
      conclusion: 'One extreme result in any test is enough to lose the quiet label, and one row changing can move other students in or out too.',
    },
    {
      name: 'Farhan sits test 10 and scores lowest',
      hypothesis: 'Chitra is no longer the bottom of test 10, but she still tops test 20, so the answer does not change.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into exam (exam_id, student_id, score) values (10, 6, 50)'],
      changesResult: false,
      why: 'Farhan is now the minimum of test 10 and therefore not quiet; Chitra remains disqualified by test 20.',
      conclusion: 'A student is judged across all of their tests, so escaping one extreme is not enough.',
    },
  ],
  teaching: {
    scenario: 'A coaching institute wants to find students who blend into the middle of every mock test, never best and never worst, so mentors can check in with them.',
    statement: 'A quiet student sat at least one exam and, in every exam they sat, scored neither the highest nor the lowest score of that exam. Return student_id and student_name of every quiet student, ordered by student_id.',
    objective: 'Express a “never” rule over a student’s rows with NOT EXISTS, and compare each row with its own exam’s MAX and MIN.',
    assumptions: ['A score tied for the highest or lowest of an exam counts as highest or lowest.', 'A student alone in an exam is both its highest and lowest.', 'Students with no exam rows are not quiet.'],
    intuition: 'For each student, search their exam rows for one where their score equals that exam’s top or bottom score. Quiet students are the ones for whom that search finds nothing, as long as they sat something.',
    construction: ['Start from student.', 'Require at least one exam row.', 'Look for an exam row equal to the max of its exam.', 'Or equal to the min of its exam.', 'Keep students where no such row exists, sorted by id.'],
    processing: 'FROM student → WHERE EXISTS (any exam) AND NOT EXISTS (an exam row equal to its exam’s MAX or MIN) → SELECT → ORDER BY student_id.',
    complexity: 'With an index on exam(exam_id), each check is a lookup: roughly O(e log e) overall for e exam rows.',
    mistakes: ['Listing students with no exams.', 'Using ROW_NUMBER, so a tied top score disqualifies only one student.', 'Putting a window function in WHERE.'],
    hints: ['What does NOT EXISTS return for a student with no exam rows at all?', 'If two students share the top mark, are both “the highest”?'],
    edgeCases: ['Ties at the top or bottom disqualify everyone tied.', 'A one-student exam disqualifies that student.', 'Everyone equal in an exam: all are extreme.', 'Nobody quiet: empty.'],
    postgresNotes: ['Window functions cannot appear in WHERE in PostgreSQL or MySQL 8; filter on them in an outer query.', 'PostgreSQL requires an alias on every subquery in FROM, as in the RANK alternative.'],
    practice: 'List instead the students who were the lowest scorer in at least one exam, with the number of exams where that happened.',
  },
};
