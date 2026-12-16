import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
where (select avg(x.gpa) from enrollments x where x.student_id = s.student_id) >= 2.5
group by s.student_id
having sum(case when c.mandatory = 'Yes' and e.grade = 'A' then 1 else 0 end)
       = sum(case when c.mandatory = 'Yes' then 1 else 0 end)
   and sum(case when c.mandatory = 'No' and e.grade is not null then 1 else 0 end) >= 2
   and sum(case when c.mandatory = 'No' and e.grade not in ('A', 'B') then 1 else 0 end) = 0
order by s.student_id;`;

export const topStudentsMandatoryElectiveGpa: SqlProblemDef = {
  id: 'top-students-mandatory-elective-gpa',
  title: 'Top students: mandatory A grades, two good electives and a 2.5 GPA',
  catalogueIds: ['lc3188'],
  interpreted: false,
  area: 14,
  concepts: ['several conditional counts in one HAVING', 'LEFT JOIN makes a missing mandatory course visible', 'correlated subquery for an average over all enrollments', 'inclusive threshold on a numeric average'],
  tables: [
    {
      name: 'students',
      meaning: 'Students of a university and the major each one studies.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'name', type: 'text', meaning: 'Student’s first name.' },
        { name: 'major', type: 'text', meaning: 'The subject the student majors in.' },
      ],
    },
    {
      name: 'courses',
      meaning: 'Courses offered, each belonging to one major and marked as mandatory or elective for it.',
      columns: [
        { name: 'course_id', type: 'integer', primaryKey: true, meaning: 'Course number.' },
        { name: 'name', type: 'text', meaning: 'Course title.' },
        { name: 'credits', type: 'integer', meaning: 'Credits the course is worth.' },
        { name: 'major', type: 'text', meaning: 'The major this course belongs to.' },
        { name: 'mandatory', type: 'text', meaning: "'Yes' if every student of the major must take it, 'No' if it is an elective." },
      ],
    },
    {
      name: 'enrollments',
      meaning: 'Each time a student took a course in a semester, with the letter grade and the grade points earned.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, references: 'students.student_id', meaning: 'The student who took the course.' },
        { name: 'course_id', type: 'integer', primaryKey: true, references: 'courses.course_id', meaning: 'The course taken.' },
        { name: 'semester', type: 'text', primaryKey: true, meaning: "The semester it was taken, such as 'Spring 2025'." },
        { name: 'grade', type: 'text', meaning: "Letter grade earned: 'A', 'B', 'C', 'D' or 'F'." },
        { name: 'gpa', type: 'numeric(3,2)', meaning: 'Grade points for this enrollment on a 0 to 4 scale.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Anika and Faizan meet every rule; Varun has a B in a mandatory course, Leela took only one elective and Pooja has a C in an elective.',
      rows: {
        students: [
          [41, 'Anika', 'Computer Science'],
          [42, 'Varun', 'Computer Science'],
          [43, 'Leela', 'Computer Science'],
          [44, 'Faizan', 'Economics'],
          [45, 'Pooja', 'Economics'],
        ],
        courses: [
          [501, 'Data Structures', 4, 'Computer Science', 'Yes'],
          [502, 'Algorithms', 4, 'Computer Science', 'Yes'],
          [503, 'Databases', 3, 'Computer Science', 'No'],
          [504, 'Networks', 3, 'Computer Science', 'No'],
          [505, 'Graphics', 3, 'Computer Science', 'No'],
          [511, 'Microeconomics', 4, 'Economics', 'Yes'],
          [512, 'Econometrics', 3, 'Economics', 'No'],
          [513, 'Public Finance', 3, 'Economics', 'No'],
        ],
        enrollments: [
          [41, 501, 'Fall 2024', 'A', 4.0],
          [41, 502, 'Spring 2025', 'A', 4.0],
          [41, 503, 'Spring 2025', 'B', 3.0],
          [41, 504, 'Fall 2025', 'A', 4.0],
          [42, 501, 'Fall 2024', 'A', 4.0],
          [42, 502, 'Spring 2025', 'B', 3.0],
          [42, 503, 'Spring 2025', 'A', 4.0],
          [42, 504, 'Fall 2025', 'A', 4.0],
          [43, 501, 'Fall 2024', 'A', 4.0],
          [43, 502, 'Spring 2025', 'A', 4.0],
          [43, 503, 'Fall 2025', 'A', 4.0],
          [44, 511, 'Fall 2024', 'A', 4.0],
          [44, 512, 'Spring 2025', 'B', 3.0],
          [44, 513, 'Fall 2025', 'B', 3.0],
          [45, 511, 'Fall 2024', 'A', 4.0],
          [45, 512, 'Spring 2025', 'A', 4.0],
          [45, 513, 'Fall 2025', 'C', 2.0],
        ],
      },
    },
    {
      id: 'gpa-and-borderline',
      name: 'Outside courses drag the GPA; exactly 2.5 passes',
      why: 'Sana passes every major rule but low grades outside Mathematics pull her average to 2.0; Omar averages exactly 2.5, which is enough; Ravi’s second elective is from another major; Kiran skipped Poetry.',
      rows: {
        students: [
          [51, 'Sana', 'Mathematics'],
          [52, 'Omar', 'Mathematics'],
          [53, 'Ritu', 'Literature'],
          [54, 'Kiran', 'Literature'],
          [55, 'Ravi', 'Mathematics'],
        ],
        courses: [
          [601, 'Calculus', 4, 'Mathematics', 'Yes'],
          [602, 'Topology', 3, 'Mathematics', 'No'],
          [603, 'Statistics', 3, 'Mathematics', 'No'],
          [611, 'Poetry', 3, 'Literature', 'Yes'],
          [612, 'Drama', 3, 'Literature', 'No'],
          [613, 'Novels', 3, 'Literature', 'No'],
        ],
        enrollments: [
          [51, 601, 'Fall 2024', 'A', 4.0],
          [51, 602, 'Fall 2024', 'B', 3.0],
          [51, 603, 'Spring 2025', 'B', 3.0],
          [51, 611, 'Spring 2025', 'D', 1.0],
          [51, 612, 'Fall 2025', 'D', 1.0],
          [51, 613, 'Fall 2025', 'F', 0.0],
          [52, 601, 'Fall 2024', 'A', 4.0],
          [52, 602, 'Fall 2024', 'B', 3.0],
          [52, 603, 'Spring 2025', 'B', 3.0],
          [52, 611, 'Spring 2025', 'F', 0.0],
          [53, 611, 'Fall 2024', 'A', 4.0],
          [53, 612, 'Spring 2025', 'A', 4.0],
          [53, 613, 'Spring 2025', 'A', 4.0],
          [54, 612, 'Fall 2024', 'A', 4.0],
          [54, 613, 'Spring 2025', 'A', 4.0],
          [54, 601, 'Spring 2025', 'A', 4.0],
          [55, 601, 'Fall 2024', 'A', 4.0],
          [55, 602, 'Spring 2025', 'A', 4.0],
          [55, 612, 'Spring 2025', 'A', 4.0],
        ],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Neha has a B in the mandatory course, Aman took only one elective and Tara has no enrollments at all, so the answer is empty.',
      rows: {
        students: [
          [61, 'Neha', 'Design'],
          [62, 'Aman', 'Design'],
          [63, 'Tara', 'Design'],
        ],
        courses: [
          [701, 'Typography', 3, 'Design', 'Yes'],
          [702, 'Branding', 3, 'Design', 'No'],
          [703, 'Motion', 3, 'Design', 'No'],
        ],
        enrollments: [
          [61, 701, 'Fall 2024', 'B', 3.0],
          [61, 702, 'Spring 2025', 'A', 4.0],
          [61, 703, 'Spring 2025', 'A', 4.0],
          [62, 701, 'Fall 2024', 'A', 4.0],
          [62, 702, 'Spring 2025', 'A', 4.0],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id'],
      rows: [[41], [44]],
    },
    'gpa-and-borderline': {
      columns: ['student_id'],
      rows: [[52], [53]],
    },
    'nobody-qualifies': {
      columns: ['student_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each student who passes all three rules.',
      why: 'The question asks only for the student numbers of the top performers.',
      how: 'In the sample the surviving groups are students 41 and 44.',
      alternatives: 'Adding s.name to the output would mean adding s.name to the GROUP BY as well.',
      tradeoff: 'Selecting the key alone keeps the GROUP BY minimal and matches the required output.',
      when: 'Reports that list the members of a population who pass a set of tests.',
    },
    {
      line: 2,
      what: 'Reads the students, calling the table s.',
      why: 'Each student’s major decides which mandatory and elective courses apply to them.',
      how: 'The sample has three Computer Science and two Economics students.',
      alternatives: 'Starting from enrollments would lose mandatory courses a student never took.',
      tradeoff: 'Starting from students and courses builds the full checklist before grades are looked at.',
      when: 'Any “did they meet every requirement” question.',
    },
    {
      line: 3,
      what: 'Pairs each student with every course of their own major, mandatory or elective.',
      why: 'The rules are about the major’s courses, so each student needs one row per such course.',
      how: 'Each Computer Science student gets five rows (501 to 505); each Economics student gets three (511 to 513).',
      alternatives: 'Correlated subqueries per rule could replace the join, at the cost of three separate lookups.',
      tradeoff: 'One join feeds every rule at once; it drops students whose major has no courses.',
      when: 'Checklist-style problems that compare what is required with what was done.',
    },
    {
      line: 4,
      what: 'Attaches the student’s enrollment in each of those courses, keeping courses never taken.',
      why: 'A missing mandatory course must stay as a row with a NULL grade so it fails the mandatory rule.',
      how: 'Leela’s rows for Networks and Graphics find no enrollment and keep NULL grades; Anika’s four taken courses get their grades.',
      alternatives: 'An inner join would drop missing courses and let a student skip a mandatory one.',
      tradeoff: 'The LEFT JOIN adds NULL rows that each rule must treat carefully, which the CASE expressions do.',
      when: 'Whenever “not taken” must count differently from “taken with a low grade”.',
    },
    {
      line: 5,
      what: 'Keeps only students whose average grade points over all their enrollments is at least 2.5.',
      why: 'The GPA rule covers every course the student took, including courses outside the major, which the join above does not bring in.',
      how: 'Anika averages (4 + 4 + 3 + 4) / 4 = 3.75 and stays; in the edge case Sana averages 12 / 6 = 2.0 and is removed.',
      alternatives: 'A CTE that groups enrollments by student with HAVING avg(gpa) >= 2.5, joined in, gives the same filter.',
      tradeoff: 'The correlated subquery reads clearly per student; the CTE computes every average once.',
      when: 'When one rule needs a different set of rows from the rest of the query.',
    },
    {
      line: 6,
      what: 'Makes one group per student.',
      why: 'The three counting rules are evaluated over each student’s checklist rows together.',
      how: 'Faizan’s three Economics rows, Microeconomics A and two B electives, form one group.',
      alternatives: 'Grouping by s.student_id, s.name would let the name be shown too.',
      tradeoff: 'Grouping by the key alone is enough here because only the key is selected.',
      when: 'Per-entity tests built from several conditional counts.',
    },
    {
      line: 7,
      what: 'Counts the mandatory courses in which the student got an A.',
      why: 'Every mandatory course needs an A; this is the left side of that comparison.',
      how: 'Anika has A in both 501 and 502, so 2; Varun has A only in 501, so 1.',
      alternatives: "count(*) filter (where c.mandatory = 'Yes' and e.grade = 'A') says the same thing in PostgreSQL syntax.",
      tradeoff: 'CASE inside SUM works in every database; FILTER is PostgreSQL-specific but reads more directly.',
      when: 'Counting only the rows that meet a condition inside a group.',
    },
    {
      line: 8,
      what: 'Requires that count to equal the number of mandatory courses in the major.',
      why: 'Equal counts mean no mandatory course is missing (NULL) or below an A.',
      how: 'Computer Science has two mandatory courses: Anika 2 = 2 passes, Varun 1 = 2 fails.',
      alternatives: "Counting mandatory rows whose grade is not 'A' or is NULL, and requiring zero, is the same test.",
      tradeoff: 'Comparing two counts makes the NULL case fail automatically without a coalesce.',
      when: 'Every “all of the required items” rule.',
    },
    {
      line: 9,
      what: 'Requires at least two electives of the major to have been taken.',
      why: 'The second rule asks for two or more electives from the student’s major.',
      how: 'Anika took electives 503 and 504, so 2; Leela took only 503, so 1 and fails.',
      alternatives: "count(e.grade) filter (where c.mandatory = 'No') counts the same non-NULL grades.",
      tradeoff: 'Testing grade is not null is how the LEFT JOIN tells taken electives from untaken ones.',
      when: 'Minimum-quantity rules inside a group.',
    },
    {
      line: 10,
      what: 'Requires that no elective the student took has a grade below B.',
      why: 'Every elective taken must be an A or a B; a C or lower disqualifies.',
      how: 'Pooja’s Public Finance C makes this count 1, so she fails; Faizan’s two B grades leave it at 0.',
      alternatives: "bool_and(e.grade in ('A', 'B')) over elective rows that were taken would express the same rule.",
      tradeoff: 'NOT IN on a NULL grade gives NULL and falls to ELSE 0, so untaken electives do not count as failures here.',
      when: 'An “every one of them meets a bar” rule where some rows may be NULL.',
    },
    {
      line: 11,
      what: 'Sorts the qualifying students by number and ends the statement.',
      why: 'The question asks for ascending student_id order.',
      how: 'The sample answer lists 41 before 44.',
      alternatives: 'ORDER BY 1 also sorts by the first output column, but less readably.',
      tradeoff: 'Naming the column keeps the sort right if more columns are added later.',
      when: 'Whenever the output order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'GPA filter as a CTE',
      sql: `with good_gpa as (
  select student_id
  from enrollments
  group by student_id
  having avg(gpa) >= 2.5
)
select s.student_id
from good_gpa g
join students s on s.student_id = g.student_id
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having count(*) filter (where c.mandatory = 'Yes' and e.grade = 'A') = count(*) filter (where c.mandatory = 'Yes')
   and count(e.grade) filter (where c.mandatory = 'No') >= 2
   and count(*) filter (where c.mandatory = 'No' and e.grade not in ('A', 'B')) = 0
order by s.student_id;`,
      verdict: 'equivalent',
      explanation: 'The CTE lists students with a good average once; the main query applies the course rules with FILTER counts.',
      readability: 'Separates the GPA rule from the course rules, which some readers find clearer.',
      performance: 'Computes every student’s average in one pass instead of one subquery per student.',
      prefer: 'This for large tables; the reference when a single SELECT is wanted.',
    },
    {
      name: 'Forgetting the GPA rule',
      sql: `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having sum(case when c.mandatory = 'Yes' and e.grade = 'A' then 1 else 0 end)
       = sum(case when c.mandatory = 'Yes' then 1 else 0 end)
   and sum(case when c.mandatory = 'No' and e.grade is not null then 1 else 0 end) >= 2
   and sum(case when c.mandatory = 'No' and e.grade not in ('A', 'B') then 1 else 0 end) = 0
order by s.student_id;`,
      verdict: 'differs',
      differsOn: ['gpa-and-borderline'],
      explanation: 'Sana passes every course rule but her 2.0 average from outside courses should keep her out.',
      readability: 'Shorter, but drops one of the three rules.',
      performance: 'Saves one subquery per student.',
      prefer: 'The reference: all three rules apply.',
    },
  ],
  debugging: [
    {
      name: 'Double quotes around Yes',
      sql: `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having sum(case when c.mandatory = "Yes" and e.grade = 'A' then 1 else 0 end)
       = sum(case when c.mandatory = "Yes" then 1 else 0 end)
order by s.student_id;`,
      errorPattern: 'column "Yes" does not exist',
      what: 'PostgreSQL refuses the statement: it looks for a column called Yes.',
      where: 'Each `"Yes"` in the HAVING clause.',
      why: 'MySQL accepts double quotes for strings by default; in PostgreSQL double quotes name an identifier.',
      diagnose: 'The error names a column that is really a value you meant to compare with.',
      fix: "Write string values in single quotes: 'Yes'.",
      prevent: 'Single quotes for values, double quotes only for unusual column names.',
    },
    {
      name: 'Averaging GPA over the major’s courses only',
      sql: `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having sum(case when c.mandatory = 'Yes' and e.grade = 'A' then 1 else 0 end)
       = sum(case when c.mandatory = 'Yes' then 1 else 0 end)
   and sum(case when c.mandatory = 'No' and e.grade is not null then 1 else 0 end) >= 2
   and sum(case when c.mandatory = 'No' and e.grade not in ('A', 'B') then 1 else 0 end) = 0
   and avg(e.gpa) >= 2.5
order by s.student_id;`,
      errorPattern: null,
      differsOn: ['gpa-and-borderline'],
      what: 'No error, but a student with poor grades outside the major slips through.',
      where: '`avg(e.gpa)` in HAVING sees only the rows the join brought in.',
      why: 'The join kept only Mathematics courses for Sana, whose average there is 3.33, while her true average over all six enrollments is 2.0.',
      diagnose: 'Compute one student’s average by hand from every enrollment and compare it with the grouped value.',
      fix: 'Compute the average from all of the student’s enrollments, with a subquery or a separate CTE.',
      prevent: 'Ask, for each rule, which rows it should range over before putting it in the same group.',
    },
  ],
  experiments: [
    {
      name: 'A strict GPA threshold',
      hypothesis: 'Changing >= 2.5 to > 2.5 removes Omar, whose average is exactly 2.5.',
      caseId: 'gpa-and-borderline',
      before: REFERENCE,
      after: REFERENCE.replace('>= 2.5', '> 2.5'),
      changesResult: true,
      why: 'Omar’s grade points are 4, 3, 3 and 0, an average of exactly 2.5.',
      conclusion: '“At least 2.5” is inclusive; the boundary value belongs in the answer.',
    },
    {
      name: 'Leela takes a second elective',
      hypothesis: 'A B in Graphics gives Leela her second elective and adds her to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into enrollments (student_id, course_id, semester, grade, gpa) values (43, 505, 'Spring 2026', 'B', 3.0)"],
      changesResult: true,
      why: 'Leela now has two electives (A and B), both mandatory A grades, and an average of 3.75.',
      conclusion: 'Each rule is checked independently; meeting the last missing one is enough.',
    },
  ],
  teaching: {
    scenario: 'A university’s dean’s list goes to students who aced every mandatory course of their major, did well in at least two electives, and kept a decent overall GPA.',
    statement: 'Return the student_id of every student who took every mandatory course of their major with an A, took at least two elective courses of their major with every elective graded A or B, and has an average GPA of at least 2.5 across all their enrollments. Order by student_id ascending.',
    objective: 'Combine several conditional counts in HAVING with a correlated subquery that ranges over a different set of rows.',
    assumptions: [
      'Electives are courses of the student’s major with mandatory = \'No\'; electives from other majors do not count toward the two.',
      'Every elective of the major that the student took must be A or B.',
      'The GPA average covers every enrollment, including courses outside the major, and 2.5 itself qualifies.',
      "mandatory holds exactly 'Yes' or 'No' with that capitalisation.",
    ],
    intuition: 'Build each student’s checklist of major courses with their grades, then tick three boxes: all mandatory are A, at least two electives taken and none below B, and an overall average of 2.5 or more.',
    construction: ['Join students to the courses of their major.', 'LEFT JOIN their enrollments.', 'Filter students by their overall GPA with a correlated subquery.', 'Group by student and test the three counting rules in HAVING.', 'Order by student_id.'],
    processing: 'FROM students → JOIN courses → LEFT JOIN enrollments → WHERE GPA subquery → GROUP BY student → HAVING three rules → SELECT → ORDER BY.',
    complexity: 'One row per student per major course, plus one average per student from the subquery: about O(students × courses + enrollments).',
    mistakes: ['Averaging GPA only over the major’s courses.', 'Counting electives from other majors.', 'An inner join that hides an untaken mandatory course.', 'Using > 2.5 instead of >= 2.5.'],
    hints: ['Which rows should the GPA average range over?', 'How does an untaken mandatory course show up after a LEFT JOIN?', 'What does NOT IN return when the grade is NULL?'],
    edgeCases: ['An average of exactly 2.5 qualifies.', 'Low grades outside the major can still fail the GPA rule.', 'An elective from another major does not count.', 'A student with no enrollments has a NULL average and is excluded.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      "MySQL's ENUM('Yes','No') becomes a text column here; comparisons are case-sensitive in PostgreSQL, unlike MySQL's default collation.",
      'The source column GPA becomes gpa: PostgreSQL folds unquoted names to lower case, so a capitalised name would need double quotes everywhere.',
      'AVG over numeric returns numeric in PostgreSQL, so the comparison with 2.5 is exact, with no float rounding.',
      "MySQL's SUM(condition) becomes SUM(CASE … THEN 1 ELSE 0 END) or COUNT(*) FILTER (WHERE …).",
    ],
    practice: 'Also return each qualifying student’s overall GPA rounded to two decimals.',
  },
};
