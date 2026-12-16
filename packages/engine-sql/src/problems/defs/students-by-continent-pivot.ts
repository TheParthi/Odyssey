import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select max(case when continent = 'America' then name end) as "America",
       max(case when continent = 'Asia' then name end) as "Asia",
       max(case when continent = 'Europe' then name end) as "Europe"
from (select name, continent,
             row_number() over (partition by continent order by name) as rn
      from student) ranked
group by rn
order by rn;`;

export const studentsByContinentPivot: SqlProblemDef = {
  id: 'students-by-continent-pivot',
  title: 'Exchange students side by side by continent',
  catalogueIds: ['lc618'],
  interpreted: false,
  area: 14,
  concepts: ['ROW_NUMBER per continent', 'pivot with conditional aggregation', 'GROUP BY a position number', 'quoted output column names'],
  tables: [
    {
      name: 'student',
      meaning: 'Exchange students enrolled at a language school, one row per enrolment; the same name can appear more than once.',
      columns: [
        { name: 'name', type: 'text', meaning: 'The student’s first name as written on the enrolment form.' },
        { name: 'continent', type: 'text', meaning: "The continent the student comes from: 'America', 'Asia' or 'Europe'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three students from America, two from Asia and one from Europe: the shorter columns must be padded with NULL below their last name.',
      rows: {
        student: [
          ['Priya', 'Asia'],
          ['Diego', 'America'],
          ['Mei', 'Asia'],
          ['Hannah', 'America'],
          ['Lukas', 'Europe'],
          ['Camila', 'America'],
        ],
      },
    },
    {
      id: 'duplicates',
      name: 'A repeated name and an empty continent',
      why: 'Rosa is enrolled twice from America and must fill two rows, and nobody comes from Europe, so the Europe column is NULL on every row.',
      rows: {
        student: [
          ['Rosa', 'America'],
          ['Bruno', 'America'],
          ['Kenji', 'Asia'],
          ['Rosa', 'America'],
        ],
      },
    },
    {
      id: 'no-students',
      name: 'No students',
      why: 'With no enrolments there are no positions to group by, so the report has no rows at all.',
      rows: { student: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['America', 'Asia', 'Europe'],
      rows: [['Camila', 'Mei', 'Lukas'], ['Diego', 'Priya', null], ['Hannah', null, null]],
    },
    duplicates: {
      columns: ['America', 'Asia', 'Europe'],
      rows: [['Bruno', 'Kenji', null], ['Rosa', null, null], ['Rosa', null, null]],
    },
    'no-students': {
      columns: ['America', 'Asia', 'Europe'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Builds the America column: the one American name that sits at this row position.',
      why: 'Each output row holds at most one name per continent, so an aggregate is needed to pick it out of the group.',
      how: 'In the sample, the group for position 1 holds Camila (America), Mei (Asia) and Lukas (Europe); the CASE keeps only Camila and MAX returns it.',
      alternatives: "min(...) works just as well, and FILTER is another spelling: max(name) filter (where continent = 'America').",
      tradeoff: 'MAX over a CASE is the most portable pivot; FILTER is clearer but PostgreSQL-specific.',
      when: 'Any time rows must be turned into a fixed set of named columns.',
    },
    {
      line: 2,
      what: 'Builds the Asia column the same way, keeping only Asian names in each position group.',
      why: 'Asia has fewer students than America, so some groups contain no Asian row at all.',
      how: 'Position 3 in the sample holds only Hannah; the CASE yields NULL for her, so MAX of nothing but NULL gives NULL.',
      alternatives: 'A separate subquery per continent joined on position would also work but needs a full outer join.',
      tradeoff: 'Conditional aggregation pads with NULL automatically, with no join to get wrong.',
      when: 'Pivots where some categories have fewer entries than others.',
    },
    {
      line: 3,
      what: 'Builds the Europe column and names it with a capital E, inside double quotes.',
      why: 'The required output columns are America, Asia and Europe with capitals, and PostgreSQL folds unquoted names to lower case.',
      how: 'Lukas is the only European in the sample, so only the position 1 row has a Europe value; positions 2 and 3 show NULL.',
      alternatives: 'Writing as Europe without quotes gives a column called europe, which is the same data under a lower-case name.',
      tradeoff: 'Quoted names keep the capitals but must then be quoted every time they are referred to later.',
      when: 'Whenever an output name must keep upper-case letters or contain spaces.',
    },
    {
      line: 4,
      what: 'Opens a derived table that reads every student with their name and continent.',
      why: 'The row position must be computed first, and a window result cannot be grouped in the same SELECT level.',
      how: 'All six sample rows pass through, each with the continent it came from.',
      alternatives: 'A CTE (WITH ranked AS (...)) gives the same intermediate table a name before the main query.',
      tradeoff: 'The derived table keeps one statement; the CTE reads more top-down but is the same plan.',
      when: 'Whenever a window function result is then grouped or filtered.',
    },
    {
      line: 5,
      what: 'Numbers the students inside each continent 1, 2, 3 in alphabetical order of name.',
      why: 'The k-th name of every continent must land on the k-th output row, so each name needs its position.',
      how: 'America gets Camila 1, Diego 2, Hannah 3; Asia gets Mei 1, Priya 2; Europe gets Lukas 1.',
      alternatives: 'RANK or DENSE_RANK would give two equal names the same number and merge them into one row.',
      tradeoff: 'ROW_NUMBER always gives distinct positions, so duplicate enrolments each keep their own row.',
      when: 'Lining up parallel lists by position, or picking the n-th item of each group.',
    },
    {
      line: 6,
      what: 'Reads the student table and closes the derived table, naming it ranked.',
      why: 'PostgreSQL requires every derived table in FROM to have an alias.',
      how: 'The ranked table has six rows in the sample: name, continent and rn for each enrolment.',
      alternatives: 'Since PostgreSQL 16 the alias may be omitted, but older versions reject a nameless subquery.',
      tradeoff: 'Always naming it costs one word and works on every version.',
      when: 'Every subquery used as a table in FROM.',
    },
    {
      line: 7,
      what: 'Makes one group per row position, gathering the k-th name from every continent.',
      why: 'Each output row is exactly one position, holding that position’s name from each continent side by side.',
      how: 'The sample has positions 1, 2 and 3, so three groups and three output rows.',
      alternatives: 'Grouping by continent instead would give one row per continent, the opposite of the wanted shape.',
      tradeoff: 'Grouping by a computed position is unusual but is exactly what a side-by-side pivot needs.',
      when: 'Turning several vertical lists into one table of parallel columns.',
    },
    {
      line: 8,
      what: 'Lists the rows from position 1 down and ends the statement.',
      why: 'Any row order is accepted, but position order keeps each column alphabetical from top to bottom.',
      how: 'Camila/Mei/Lukas first, then Diego/Priya, then Hannah alone.',
      alternatives: 'Dropping the ORDER BY gives the same rows in an order PostgreSQL chooses.',
      tradeoff: 'The sort costs a little but makes the report readable as a table.',
      when: 'Whenever a human will read the pivot down the columns.',
    },
  ],
  alternatives: [
    {
      name: 'Named step with a CTE and FILTER',
      sql: `with ranked as (
  select name, continent,
         row_number() over (partition by continent order by name) as rn
  from student
)
select max(name) filter (where continent = 'America') as "America",
       max(name) filter (where continent = 'Asia') as "Asia",
       max(name) filter (where continent = 'Europe') as "Europe"
from ranked
group by rn
order by rn;`,
      verdict: 'equivalent',
      explanation: 'The same numbering in a named CTE, and FILTER in place of CASE inside MAX.',
      readability: 'Reads top-down: number the students, then spread them into columns.',
      performance: 'The same sort per continent and the same single grouping pass.',
      prefer: 'This when the numbering step deserves a name; the reference when one SELECT is wanted.',
    },
    {
      name: 'RANK instead of ROW_NUMBER',
      sql: `select max(case when continent = 'America' then name end) as "America",
       max(case when continent = 'Asia' then name end) as "Asia",
       max(case when continent = 'Europe' then name end) as "Europe"
from (select name, continent,
             rank() over (partition by continent order by name) as rn
      from student) ranked
group by rn
order by rn;`,
      verdict: 'differs',
      differsOn: ['duplicates'],
      explanation: 'Both Rosa enrolments get rank 2, fall into the same group and collapse into one row, so one Rosa disappears.',
      readability: 'Looks identical; the difference hides in one word.',
      performance: 'The same cost.',
      prefer: 'The reference: duplicates are allowed and each enrolment must be shown.',
    },
  ],
  debugging: [
    {
      name: 'MySQL IF() inside MAX',
      sql: `select max(if(continent = 'America', name, null)) as "America",
       max(if(continent = 'Asia', name, null)) as "Asia",
       max(if(continent = 'Europe', name, null)) as "Europe"
from (select name, continent,
             row_number() over (partition by continent order by name) as rn
      from student) ranked
group by rn;`,
      errorPattern: 'function if\\(',
      what: 'PostgreSQL refuses the statement before running it.',
      where: "`if(continent = 'America', name, null)`.",
      why: 'IF() is a MySQL function; PostgreSQL has no function of that name and uses CASE WHEN for conditional values.',
      diagnose: 'An error saying function if(boolean, text, unknown) does not exist.',
      fix: "Write `case when continent = 'America' then name end` instead.",
      prevent: 'Use CASE for conditional values: it is standard SQL and works everywhere.',
    },
    {
      name: 'Numbering without a partition',
      sql: `select max(case when continent = 'America' then name end) as "America",
       max(case when continent = 'Asia' then name end) as "Asia",
       max(case when continent = 'Europe' then name end) as "Europe"
from (select name, continent,
             row_number() over (order by name) as rn
      from student) ranked
group by rn
order by rn;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates'],
      what: 'No error, but every name lands on its own row and the other two columns of that row are NULL.',
      where: '`row_number() over (order by name)` numbers all students in one sequence.',
      why: 'Without PARTITION BY continent, positions are counted across the whole school, so no two continents share a position.',
      diagnose: 'The report has as many rows as students, each with only one non-NULL cell.',
      fix: 'Add `partition by continent` so each continent restarts at 1.',
      prevent: 'Ask what the numbering restarts on; that is the PARTITION BY.',
    },
    {
      name: 'Single-quoted column names',
      sql: `select max(case when continent = 'America' then name end) as 'America'
from (select name, continent,
             row_number() over (partition by continent order by name) as rn
      from student) ranked
group by rn;`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL stops with a syntax error.',
      where: "`as 'America'`.",
      why: 'Single quotes make a string value in PostgreSQL, not a name; names with capitals go in double quotes.',
      diagnose: 'A syntax error pointing at the quoted alias.',
      fix: 'Write `as "America"`.',
      prevent: 'Single quotes for values, double quotes for names.',
    },
  ],
  experiments: [
    {
      name: 'A second European arrives with an earlier name',
      hypothesis: 'Astrid sorts before Lukas, so she takes position 1 in the Europe column and pushes Lukas to position 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into student (name, continent) values ('Astrid', 'Europe')"],
      changesResult: true,
      why: 'Europe is renumbered alphabetically: Astrid 1, Lukas 2, so row 2 now shows Lukas instead of NULL.',
      conclusion: 'Positions are recomputed from scratch on every run; a new name can shift every name below it.',
    },
    {
      name: 'Drop the double quotes on the aliases',
      hypothesis: 'Unquoted aliases only change the column names to lower case; the cells stay the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select max(case when continent = 'America' then name end) as America,
       max(case when continent = 'Asia' then name end) as Asia,
       max(case when continent = 'Europe' then name end) as Europe
from (select name, continent,
             row_number() over (partition by continent order by name) as rn
      from student) ranked
group by rn
order by rn;`,
      changesResult: false,
      why: 'PostgreSQL folds America to america; the rows are untouched and Odyssey compares values, not names.',
      conclusion: 'Quoting matters for how the header reads, not for which rows come back.',
    },
  ],
  teaching: {
    scenario: 'A language school keeps a list of exchange students and the continent each comes from. The welcome board shows three columns, America, Asia and Europe, each listing its students alphabetically.',
    statement: 'Return columns America, Asia and Europe. Row k holds the k-th name, in alphabetical order, of each continent; a continent with fewer than k students shows NULL. Duplicate enrolments each take a row. America has at least as many students as each other continent. Any row order is accepted.',
    objective: 'Number rows within each group with ROW_NUMBER, then pivot by grouping on that number with conditional aggregation.',
    assumptions: [
      "continent is always 'America', 'Asia' or 'Europe'.",
      'A repeated name is a separate enrolment and is listed once per enrolment.',
      'Names sort by PostgreSQL’s default text ordering; the data avoids names whose order depends on collation.',
    ],
    intuition: 'Give every student a position number inside their continent; then everyone with position 1 goes on the first row, everyone with position 2 on the second, and so on.',
    construction: [
      'Number students per continent by name with ROW_NUMBER.',
      'Group by that number so each group is one output row.',
      'In each group, pick the America, Asia and Europe name with MAX over a CASE.',
      'Quote the output names to keep their capitals.',
    ],
    processing: 'Inner FROM student → window ROW_NUMBER per continent → outer FROM ranked → GROUP BY rn → MAX(CASE …) per continent → SELECT with quoted aliases → ORDER BY rn.',
    complexity: 'One sort of the students per continent for the window, then one grouping pass: about O(n log n).',
    mistakes: [
      'Forgetting PARTITION BY, so positions run across all continents.',
      'Using RANK or DENSE_RANK, which merges duplicate names into one row.',
      'Writing aliases in single quotes or without quotes when capitals are required.',
    ],
    hints: [
      'What number would tell you which row a name belongs on?',
      'Once every name has a row number, what do you group by?',
      'How do you pick only the American name out of a group of up to three?',
    ],
    edgeCases: ['A continent with no students: its column is all NULL.', 'The same name twice: two rows.', 'No students at all: no rows.'],
    postgresNotes: [
      'Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case; MySQL accepts single or back quotes.',
      'MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE WHEN.',
      'PostgreSQL also offers FILTER (WHERE …) on aggregates, a cleaner pivot spelling than CASE.',
    ],
    practice: 'Add a fourth column for Africa, then insert three African students and check the report grows to the longest continent list.',
  },
};
