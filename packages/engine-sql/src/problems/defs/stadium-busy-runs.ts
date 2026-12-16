import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.id, s.visit_date, s.people
from stadium s
where exists (
  select 1
  from stadium a
  join stadium b on b.id = a.id + 1
  join stadium c on c.id = a.id + 2
  where a.people >= 100 and b.people >= 100 and c.people >= 100
    and s.id between a.id and a.id + 2
)
order by s.visit_date;`;

export const stadiumBusyRuns: SqlProblemDef = {
  id: 'stadium-busy-runs',
  title: 'Runs of three or more busy days',
  catalogueIds: ['lc601'],
  interpreted: false,
  area: 14,
  concepts: ['islands of consecutive rows', 'EXISTS over a three-way self-join', 'a row belongs to a run if some triple covers it', 'window versions with LAG/LEAD or id − row_number'],
  tables: [
    {
      name: 'stadium',
      meaning: 'Daily visitor counts at a city sports stadium. Each day gets the next id, so consecutive ids are consecutive records.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Record number; it increases with the date.' },
        { name: 'visit_date', type: 'date', meaning: 'The day; one record per day.' },
        { name: 'people', type: 'integer', meaning: 'Visitors that day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ids 2–3 are busy but only two in a row; ids 5–8 are four busy records in a row, so all four are listed.',
      rows: {
        stadium: [
          [1, '2026-05-01', 40],
          [2, '2026-05-02', 180],
          [3, '2026-05-03', 120],
          [4, '2026-05-04', 99],
          [5, '2026-05-05', 140],
          [6, '2026-05-06', 100],
          [7, '2026-05-07', 310],
          [8, '2026-05-08', 205],
          [9, '2026-05-09', 12],
        ],
      },
    },
    {
      id: 'two-runs',
      name: 'Exactly three, then three more',
      why: 'Two separate runs of exactly three busy records (ids 1–3 and 5–7); 100 people counts as busy, and 99 at id 4 splits them.',
      rows: {
        stadium: [
          [1, '2026-06-01', 100],
          [2, '2026-06-02', 101],
          [3, '2026-06-03', 150],
          [4, '2026-06-04', 99],
          [5, '2026-06-05', 230],
          [6, '2026-06-06', 100],
          [7, '2026-06-07', 400],
        ],
      },
    },
    {
      id: 'never-three',
      name: 'Never three in a row',
      why: 'Busy days come at most two at a time, so no record belongs to a run of three and the answer is empty.',
      rows: {
        stadium: [
          [1, '2026-07-01', 150],
          [2, '2026-07-02', 160],
          [3, '2026-07-03', 20],
          [4, '2026-07-04', 170],
          [5, '2026-07-05', 180],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'visit_date', 'people'],
      rows: [[5, '2026-05-05', 140], [6, '2026-05-06', 100], [7, '2026-05-07', 310], [8, '2026-05-08', 205]],
    },
    'two-runs': {
      columns: ['id', 'visit_date', 'people'],
      rows: [[1, '2026-06-01', 100], [2, '2026-06-02', 101], [3, '2026-06-03', 150], [5, '2026-06-05', 230], [6, '2026-06-06', 100], [7, '2026-06-07', 400]],
    },
    'never-three': {
      columns: ['id', 'visit_date', 'people'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the whole record — id, date and visitors — for each record that passes the test.',
      why: 'The question lists every record that is part of a busy run.',
      how: 'Each record is tested once, so no record can appear twice.',
      alternatives: 'Collecting ids from the triples and joining back would need DISTINCT.',
      tradeoff: 'Testing each record with EXISTS avoids duplicates by design.',
      when: 'Listing rows that belong to some pattern.',
    },
    {
      line: 2,
      what: 'Reads every record as a candidate, calling it `s`.',
      why: 'Any record may sit at the start, middle or end of a busy run.',
      how: 'Nine records in the sample.',
      alternatives: 'Reading only busy records first would save a little work.',
      tradeoff: 'The test inside EXISTS already requires the record to be busy.',
      when: 'Pattern tests on every row.',
    },
    {
      line: 3,
      what: 'Keeps a record if at least one busy triple covers it.',
      why: 'A record is in a run of three or more exactly when some three consecutive busy records include it.',
      how: 'EXISTS is true as soon as the subquery finds one matching triple.',
      alternatives: 'Three separate tests for “s is first”, “s is middle”, “s is last” of a triple.',
      tradeoff: 'One covering test is shorter than three position tests.',
      when: 'Membership in any of several overlapping windows.',
    },
    {
      line: 4,
      what: 'The subquery needs no columns; it only has to find a row.',
      why: 'EXISTS only asks whether a row exists.',
      how: '`select 1` is the usual way to say “the values do not matter”.',
      alternatives: '`select *` behaves the same inside EXISTS.',
      tradeoff: 'select 1 makes the intent obvious to a reader.',
      when: 'Every EXISTS subquery, whatever it searches.',
    },
    {
      line: 5,
      what: 'Reads the records again as `a`, the first record of a triple.',
      why: 'Every record could start a triple.',
      how: 'This is a second, independent reading of the same table.',
      alternatives: 'A window over ids would see neighbours without re-reading.',
      tradeoff: 'Self-joins need consecutive ids; windows do not.',
      when: 'Self-joins on sequence numbers.',
    },
    {
      line: 6,
      what: 'Attaches the next record as `b`.',
      why: 'A triple is three consecutive ids.',
      how: '`b.id = a.id + 1`: the record one id later.',
      alternatives: '`lead(people) over (order by id)`.',
      tradeoff: 'Joins rely on ids having no gaps; the problem guarantees ids follow the dates.',
      when: 'Pairing a row with the next one by id.',
    },
    {
      line: 7,
      what: 'Attaches the record after that as `c`.',
      why: 'The third record completes the triple.',
      how: '`c.id = a.id + 2`; triples near the end of the table cannot form and drop out.',
      alternatives: '`lead(people, 2) over (order by id)`.',
      tradeoff: 'Each extra record in the pattern is one more join.',
      when: 'Fixed-length windows of consecutive rows.',
    },
    {
      line: 8,
      what: 'Keeps triples whose three records all have at least 100 visitors.',
      why: 'Busy means 100 or more; all three must be busy.',
      how: '`>= 100` counts exactly 100 as busy.',
      alternatives: '`least(a.people, b.people, c.people) >= 100` says the same in one comparison.',
      tradeoff: 'Three conditions are explicit; LEAST is shorter.',
      when: 'All-of-three threshold checks.',
    },
    {
      line: 9,
      what: 'Links the triple to the candidate: the candidate’s id must be one of the triple’s three ids.',
      why: 'This is the correlation that makes the subquery about this record.',
      how: 'For id 6 the triples starting at 4, 5 and 6 are tried; the one starting at 5 is all busy.',
      alternatives: '`s.id in (a.id, a.id + 1, a.id + 2)`.',
      tradeoff: 'BETWEEN is inclusive at both ends, which is what is needed here.',
      when: 'Testing whether a value falls inside a small window.',
    },
    {
      line: 11,
      what: 'Lists the records by date and ends the statement.',
      why: 'The question asks for date order, so order is part of the answer.',
      how: 'Dates and ids increase together.',
      alternatives: '`order by s.id` gives the same order.',
      tradeoff: 'Sort by the column the question names.',
      when: 'Time series output read in date order.',
    },
  ],
  alternatives: [
    {
      name: 'Islands with id − row_number',
      sql: `select id, visit_date, people
from (
  select id, visit_date, people, count(*) over (partition by grp) as run_length
  from (
    select id, visit_date, people, id - row_number() over (order by id) as grp
    from stadium
    where people >= 100
  ) busy
) runs
where run_length >= 3
order by visit_date;`,
      verdict: 'equivalent',
      explanation: 'Among busy records, id minus the row number is constant inside a run of consecutive ids, so it labels each island; runs of three or more are kept.',
      readability: 'A famous trick; puzzling the first time.',
      performance: 'Two window passes; no self-joins.',
      prefer: 'This for long runs or many rows. Odyssey’s trace cannot draw window functions, so the reference uses joins.',
    },
    {
      name: 'Only the start of each triple',
      sql: `select a.id, a.visit_date, a.people
from stadium a
join stadium b on b.id = a.id + 1
join stadium c on c.id = a.id + 2
where a.people >= 100 and b.people >= 100 and c.people >= 100
order by a.visit_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'two-runs'],
      explanation: 'Lists only records that start a busy triple, so the last two records of every run are missing.',
      readability: 'Simple, but answers a different question.',
      performance: 'Same joins.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'More than 100 instead of at least 100',
      sql: `select s.id, s.visit_date, s.people
from stadium s
where exists (
  select 1
  from stadium a
  join stadium b on b.id = a.id + 1
  join stadium c on c.id = a.id + 2
  where a.people > 100 and b.people > 100 and c.people > 100
    and s.id between a.id and a.id + 2
)
order by s.visit_date;`,
      errorPattern: null,
      differsOn: ['sample', 'two-runs'],
      what: 'No error; runs that include a day with exactly 100 visitors are broken.',
      where: '`> 100` in the busy test.',
      why: 'A day with 100 people counts as busy, and `>` excludes it.',
      diagnose: 'Look for a value of exactly 100 inside a missing run.',
      fix: 'Use `>= 100`.',
      prevent: 'Read “at least” as >=.',
    },
    {
      name: 'Unqualified id in the subquery',
      sql: `select s.id, s.visit_date, s.people
from stadium s
where exists (
  select 1
  from stadium a
  join stadium b on b.id = a.id + 1
  join stadium c on c.id = a.id + 2
  where a.people >= 100 and b.people >= 100 and c.people >= 100
    and id between a.id and a.id + 2
);`,
      errorPattern: 'column reference "id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: '`id between …` inside the subquery.',
      why: 'Inside the subquery a, b and c all have an id column, so a bare `id` is ambiguous.',
      diagnose: 'The error names the column; count the tables in scope that have it.',
      fix: 'Write `s.id`.',
      prevent: 'Qualify every column in self-joins and correlated subqueries.',
    },
  ],
  experiments: [
    {
      name: 'One quiet day in the middle of the run',
      hypothesis: 'Dropping id 6 to 80 visitors breaks the run of four into pieces too short to count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update stadium set people = 80 where id = 6'],
      why: 'Ids 5 and 7–8 are left as runs of one and two, so nothing qualifies.',
      conclusion: 'One record decides whether its neighbours are part of a run.',
      changesResult: true,
    },
    {
      name: 'List the busy triples themselves',
      hypothesis: 'A run of four contains two overlapping triples.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.id as first_id, c.id as last_id
from stadium a
join stadium b on b.id = a.id + 1
join stadium c on c.id = a.id + 2
where a.people >= 100 and b.people >= 100 and c.people >= 100
order by a.id;`,
      why: 'The triples 5–7 and 6–8 overlap; together they cover ids 5, 6, 7 and 8.',
      conclusion: 'Covering by overlapping triples is how the reference finds runs longer than three.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A stadium’s operations team wants every day that was part of a stretch of at least three consecutive busy records — 100 or more visitors each — to plan staffing.',
    statement: 'Return id, visit_date and people for every record that belongs to a run of three or more consecutive ids where each record has at least 100 people. Order by visit_date.',
    objective: 'Find runs of consecutive qualifying rows (islands) with a self-join and EXISTS, and know the window-function versions.',
    assumptions: ['ids increase with visit_date and have no gaps.', 'Busy means people >= 100.'],
    intuition: 'A record is in a long-enough run exactly when some three consecutive busy records include it.',
    construction: ['Build every triple a, b, c of consecutive ids.', 'Keep triples where all three are busy.', 'Keep each record covered by at least one such triple.', 'Order by date.'],
    processing: 'FROM stadium s → WHERE EXISTS runs the triple search for this s → SELECT the record → ORDER BY visit_date.',
    complexity: 'The triple join is O(n) with key lookups, and it runs per candidate: O(n²) worst case; the window version is O(n log n).',
    mistakes: ['Listing only the start of each triple.', '> 100 instead of >= 100.', 'Forgetting that a run of four or more contains overlapping triples.'],
    hints: ['When is a record part of a run of three?', 'How do you find the record right after id 5?', 'Which triples could contain record 6?'],
    edgeCases: ['Exactly 100 people counts as busy.', 'A run longer than three lists every record once.', 'No run of three: empty answer.'],
    postgresNotes: ['The same query runs in MySQL 8; the window version needs MySQL 8 or PostgreSQL.'],
    practice: 'Return one row per run instead: its first date, last date and number of days.',
  },
};
