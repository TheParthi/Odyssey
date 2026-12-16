import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.school_id, coalesce(min(e.score), -1) as score
from schools s
left join exam e on e.student_count <= s.capacity
group by s.school_id
order by s.school_id;`;

export const schoolCutoffScores: SqlProblemDef = {
  id: 'school-cutoff-scores',
  title: 'Admission cutoff score for each school',
  catalogueIds: ['lc1988'],
  interpreted: false,
  area: 11,
  concepts: ['a LEFT JOIN on an inequality', 'MIN over the rows that fit', 'COALESCE for “no answer” as -1', 'a cumulative count column'],
  tables: [
    {
      name: 'schools',
      meaning: 'Secondary schools in one district and how many new students each can take.',
      columns: [
        { name: 'school_id', type: 'integer', primaryKey: true, meaning: 'The school’s number.' },
        { name: 'capacity', type: 'integer', meaning: 'The largest number of new students the school can admit.' },
      ],
    },
    {
      name: 'exam',
      meaning: 'The district entrance exam, summarised as cumulative counts: each row says how many students scored at least that score.',
      columns: [
        { name: 'score', type: 'integer', primaryKey: true, meaning: 'A possible minimum score a school could require.' },
        { name: 'student_count', type: 'integer', meaning: 'How many students scored this score or higher. A higher score never has a larger count.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'School 1 (capacity 300) can take everyone with 400 or more (240 students); school 2’s capacity of 150 exactly equals the count at 450; school 3 (capacity 20) fits no score; school 4 fits everyone listed.',
      rows: {
        schools: [
          [1, 300],
          [2, 150],
          [3, 20],
          [4, 1000],
        ],
        exam: [
          [350, 310],
          [400, 240],
          [450, 150],
          [500, 90],
          [550, 30],
        ],
      },
    },
    {
      id: 'no-exam-data',
      name: 'No exam results yet',
      why: 'The exam table is empty, so no score can be chosen for any school and every school gets -1; the LEFT JOIN must keep them all.',
      rows: {
        schools: [
          [7, 50],
          [8, 400],
        ],
      },
    },
    {
      id: 'no-schools',
      name: 'No schools',
      why: 'Exam data exists but there are no schools to report on, so the answer is empty.',
      rows: {
        exam: [
          [420, 75],
          [480, 40],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['school_id', 'score'],
      rows: [[1, 400], [2, 450], [3, -1], [4, 350]],
    },
    'no-exam-data': {
      columns: ['school_id', 'score'],
      rows: [[7, -1], [8, -1]],
    },
    'no-schools': {
      columns: ['school_id', 'score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each school with the lowest score it can require, or -1 when no listed score works.',
      why: 'A lower cutoff admits more students, so the best valid cutoff is the smallest score whose count fits; when none fits there is no answer.',
      how: 'School 1 fits scores 400, 450, 500 and 550, and min gives 400; school 3 fits none, min is NULL, and COALESCE turns it into -1.',
      alternatives: 'A correlated subquery, coalesce((select min(score) from exam where student_count <= s.capacity), -1), gives the same value.',
      tradeoff: 'One join and one GROUP BY handle every school at once and are easy to draw.',
      when: 'Picking the best threshold from a table of cumulative counts.',
    },
    {
      line: 2,
      what: 'Reads every school, calling the table s.',
      why: 'Every school must appear in the answer, even one for which no score works.',
      how: 'The sample has four schools; school 3 will have no matching exam row.',
      alternatives: 'Starting from exam would lose schools with no fitting score.',
      tradeoff: 'Start from the table that decides which rows the answer has.',
      when: 'Per-entity reports that must list every entity.',
    },
    {
      line: 3,
      what: 'Attaches every exam score whose student count fits inside the school’s capacity.',
      why: 'A cutoff is valid only if all students at or above it could be admitted; equal to capacity still fits.',
      how: 'School 2 (capacity 150) gets 450 (150 students), 500 and 550; 400 (240 students) is too many.',
      alternatives: 'An inner join would drop school 3 and every school in the no-exam-data case instead of showing -1.',
      tradeoff: 'An inequality join pairs each school with many scores, which is fine for a short score list.',
      when: 'Matching rows by a range or limit rather than by equality.',
    },
    {
      line: 4,
      what: 'Makes one group per school.',
      why: 'The minimum fitting score is computed separately for each school.',
      how: 'School 4 (capacity 1000) collects all five scores; school 3 collects a single row of NULLs.',
      alternatives: 'Adding s.capacity to the GROUP BY changes nothing, because school_id is the key.',
      tradeoff: 'Grouping by the only column selected from schools keeps the query short and drawable.',
      when: 'Per-entity aggregates after a LEFT JOIN.',
    },
    {
      line: 5,
      what: 'Lists schools by number and ends the statement.',
      why: 'Any order is accepted; school order is easy to check.',
      how: 'The sample answer comes out as schools 1, 2, 3, 4.',
      alternatives: 'Leaving ORDER BY out is allowed because the rows are compared as a set.',
      tradeoff: 'A cheap sort that makes the output stable between runs.',
      when: 'Per-entity lists with no required order.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery per school',
      sql: `select s.school_id,
       coalesce((select min(e.score) from exam e where e.student_count <= s.capacity), -1) as score
from schools s
order by s.school_id;`,
      verdict: 'equivalent',
      explanation: 'For each school, the subquery finds the lowest fitting score; with no fitting score it returns NULL, which COALESCE turns into -1.',
      readability: 'Reads like the rule itself: “the smallest score whose count fits, else -1”.',
      performance: 'Runs the subquery once per school; with an index on student_count that is cheap.',
      prefer: 'Either; the subquery when you like each column to say its own rule.',
    },
    {
      name: 'Inner join',
      sql: `select s.school_id, min(e.score) as score
from schools s
join exam e on e.student_count <= s.capacity
group by s.school_id
order by s.school_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-exam-data'],
      explanation: 'Schools for which no score fits have no partner row and disappear instead of showing -1.',
      readability: 'Looks complete, which is why the missing schools are easy to overlook.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every school needs a row.',
    },
  ],
  debugging: [
    {
      name: 'Strictly fewer students than capacity',
      sql: `select s.school_id, coalesce(min(e.score), -1) as score
from schools s
left join exam e on e.student_count < s.capacity
group by s.school_id
order by s.school_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but a school whose capacity exactly equals a count gets a higher cutoff than necessary.',
      where: '`e.student_count < s.capacity`.',
      why: 'A school can admit exactly as many students as its capacity, so equality fits.',
      diagnose: 'School 2 (capacity 150) gets 500 instead of 450, where exactly 150 students qualify.',
      fix: 'Use <=.',
      prevent: 'Ask whether “fits within” includes the limit; capacity limits usually do.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select s.school_id, ifnull(min(e.score), -1) as score
from schools s
left join exam e on e.student_count <= s.capacity
group by s.school_id;`,
      errorPattern: 'function ifnull\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(min(e.score), -1)`.',
      why: 'IFNULL is MySQL’s; PostgreSQL uses the SQL-standard COALESCE.',
      diagnose: 'An error saying ifnull does not exist.',
      fix: 'Write `coalesce(min(e.score), -1)`.',
      prevent: 'Use COALESCE everywhere: it works in both databases.',
    },
    {
      name: 'Taking the highest fitting score',
      sql: `select s.school_id, coalesce(max(e.score), -1) as score
from schools s
left join exam e on e.student_count <= s.capacity
group by s.school_id
order by s.school_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but every school gets the strictest cutoff, admitting the fewest students.',
      where: '`max(e.score)`.',
      why: 'Every fitting score is valid, but the rule asks for the one that lets the most students apply, which is the lowest.',
      diagnose: 'Every school with a fitting score shows 550, the top score.',
      fix: 'Use min(e.score).',
      prevent: 'Ask which direction “as many as possible” pushes the threshold.',
    },
  ],
  experiments: [
    {
      name: 'School 3 grows to 30 places',
      hypothesis: 'With capacity 30, the 30 students at 550 or above now fit exactly, so school 3 gets 550 instead of -1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update schools set capacity = 30 where school_id = 3'],
      why: 'The row (550, 30) now satisfies student_count <= capacity.',
      conclusion: '-1 is not fixed: it only means no listed score fits the current capacity.',
      changesResult: true,
    },
    {
      name: 'School 1 loses one place',
      hypothesis: 'Capacity 299 instead of 300 does not change school 1’s cutoff.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update schools set capacity = 299 where school_id = 1'],
      why: 'The next lower score, 350, has 310 students, which did not fit before either; 400 with 240 students still fits.',
      conclusion: 'The cutoff only moves when the capacity crosses one of the listed counts.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A school district publishes entrance-exam results as cumulative counts — how many students scored at least each score. Each school must set a minimum score so that, even if every eligible student applies, it can take them all.',
    statement: 'For each school return school_id and score: the smallest score from the exam table whose student_count is at most the school’s capacity. Among valid scores the smallest admits the most students. If no score fits, return -1. Any order is accepted.',
    objective: 'Join on an inequality with a LEFT JOIN, take the minimum of the matching scores, and use COALESCE to report -1 when nothing matched.',
    assumptions: ['student_count is cumulative: a higher score never has a larger count.', 'The cutoff must be one of the listed scores.', 'A count equal to the capacity fits.'],
    intuition: 'For each school, keep the scores whose crowd fits through the door; the lowest of them lets the most students in. If none fits, the answer is -1.',
    construction: ['Start from schools.', 'LEFT JOIN exam on student_count <= capacity.', 'Take min(score) per school.', 'Replace NULL with -1 using COALESCE.'],
    processing: 'FROM schools → LEFT JOIN exam on count <= capacity → GROUP BY school → MIN(score) → COALESCE → SELECT → ORDER BY.',
    complexity: 'The inequality join pairs each school with up to every score: O(schools × scores), small in practice.',
    mistakes: ['Using < and missing a count exactly equal to capacity.', 'Taking max instead of min.', 'An inner join that loses -1 schools.', 'IFNULL in PostgreSQL.'],
    hints: ['Which scores could school 2 use?', 'Of the valid scores, which admits the most students?', 'What does min() return when no row matched?'],
    edgeCases: ['Capacity exactly equal to a count.', 'Capacity below every count: -1.', 'No exam data: every school -1.', 'No schools: empty.'],
    postgresNotes: ['MySQL’s IFNULL becomes COALESCE in PostgreSQL.', 'MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END.'],
    practice: 'Also return how many students would be eligible to apply at each school’s cutoff (0 when the cutoff is -1).',
  },
};
