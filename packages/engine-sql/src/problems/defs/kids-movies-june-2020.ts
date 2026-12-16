import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct c.title
from tv_program p
join content c on c.content_id = p.content_id::text
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and p.program_date >= '2020-06-01'
  and p.program_date < '2020-07-01';`;

export const kidsMoviesJune2020: SqlProblemDef = {
  id: 'kids-movies-june-2020',
  title: 'Kid-friendly movies shown in June 2020',
  catalogueIds: ['lc1495'],
  interpreted: false,
  area: 11,
  concepts: ['inner join between a schedule and a catalogue', 'DISTINCT removes repeat showings', 'a month as a half-open date range', 'casting when the two join columns have different types'],
  tables: [
    {
      name: 'tv_program',
      meaning: 'The broadcast schedule of a regional cable network: which content was shown on which day and channel. One content item is shown at most once per day.',
      columns: [
        { name: 'program_date', type: 'date', primaryKey: true, meaning: 'Day the content was broadcast.' },
        { name: 'content_id', type: 'integer', primaryKey: true, meaning: 'Number of the content that was shown, matching content.content_id written as text.' },
        { name: 'channel', type: 'text', meaning: 'Channel that broadcast it.' },
      ],
    },
    {
      name: 'content',
      meaning: 'The network’s catalogue of films and series. Its id is stored as text.',
      columns: [
        { name: 'content_id', type: 'text', primaryKey: true, meaning: 'Catalogue id, stored as text such as \'7\'.' },
        { name: 'title', type: 'text', meaning: 'Title of the film or series.' },
        { name: 'kids_content', type: 'text', meaning: "'Y' if the content is suitable for children, 'N' if not." },
        { name: 'content_type', type: 'text', meaning: "Kind of content: 'Movies' or 'Series'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Jungle Drums is a kids movie shown twice in June and must appear once. Comet Kids is a kids series, Monsoon Heist is an adult movie, and Paper Boats was only shown in May; Lighthouse Pup also qualifies.',
      rows: {
        tv_program: [
          ['2020-06-04', 1, 'Toon Tara'],
          ['2020-06-18', 1, 'Family Plus'],
          ['2020-06-09', 2, 'Toon Tara'],
          ['2020-06-11', 3, 'Cinema One'],
          ['2020-05-22', 4, 'Toon Tara'],
          ['2020-06-25', 5, 'Family Plus'],
        ],
        content: [
          ['1', 'Jungle Drums', 'Y', 'Movies'],
          ['2', 'Comet Kids', 'Y', 'Series'],
          ['3', 'Monsoon Heist', 'N', 'Movies'],
          ['4', 'Paper Boats', 'Y', 'Movies'],
          ['5', 'Lighthouse Pup', 'Y', 'Movies'],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'The first and last days of June',
      why: 'Kids movies shown on 2020-06-01 and 2020-06-30 count. The ones shown on 2020-05-31, 2020-07-01 and in June 2021 do not, which catches an off-by-one range and a month test that forgets the year.',
      rows: {
        tv_program: [
          ['2020-05-31', 11, 'Toon Tara'],
          ['2020-06-01', 12, 'Toon Tara'],
          ['2020-06-30', 13, 'Family Plus'],
          ['2020-07-01', 14, 'Family Plus'],
          ['2021-06-15', 15, 'Toon Tara'],
        ],
        content: [
          ['11', 'Kite Festival', 'Y', 'Movies'],
          ['12', 'Robo Rangoli', 'Y', 'Movies'],
          ['13', 'Tiger Trail', 'Y', 'Movies'],
          ['14', 'Snow Leopard Diaries', 'Y', 'Movies'],
          ['15', 'Moon Cart', 'Y', 'Movies'],
        ],
      },
    },
    {
      id: 'no-kids-movies',
      name: 'Nothing qualifies',
      why: 'June 2020 only had an adult movie and a kids series, so no kid-friendly movie was shown and the answer is empty.',
      rows: {
        tv_program: [
          ['2020-06-07', 21, 'Cinema One'],
          ['2020-06-08', 22, 'Toon Tara'],
        ],
        content: [
          ['21', 'Night Express', 'N', 'Movies'],
          ['22', 'Pebble Planet', 'Y', 'Series'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['title'],
      rows: [['Jungle Drums'], ['Lighthouse Pup']],
    },
    'month-edges': {
      columns: ['title'],
      rows: [['Robo Rangoli'], ['Tiger Trail']],
    },
    'no-kids-movies': {
      columns: ['title'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying title, once.',
      why: 'A movie shown several times in June would otherwise appear once per showing.',
      how: 'Jungle Drums is shown on 2020-06-04 and 2020-06-18; DISTINCT collapses the two rows into one.',
      alternatives: 'group by c.title gives the same rows and lets you add count(*) for the number of showings.',
      tradeoff: 'DISTINCT is the shortest way to say “each title once” when no counting is needed.',
      when: 'Any list of “things that happened at least once” built from an event log.',
    },
    {
      line: 2,
      what: 'Reads the broadcast schedule and calls the table p.',
      why: 'The schedule holds the dates, which decide whether a showing was in June 2020.',
      how: 'Six showings in the sample, one of them in May.',
      alternatives: 'Starting from content and joining tv_program gives the same inner join result.',
      tradeoff: 'For an inner join the starting table does not change the answer; start from the events for readability.',
      when: 'Questions about what happened during a period.',
    },
    {
      line: 3,
      what: 'Attaches each showing’s catalogue entry, converting the integer id to text so the two sides compare.',
      why: 'tv_program.content_id is an integer while content.content_id is text, and PostgreSQL will not compare the two without a cast.',
      how: 'Showing of content 1 becomes \'1\' and matches the catalogue row for Jungle Drums.',
      alternatives: 'Casting the other way, c.content_id::integer = p.content_id, fails if any catalogue id is not a number.',
      tradeoff: 'Casting the integer to text never fails; casting text to integer is stricter but can raise an error.',
      when: 'Joining tables whose key columns were given different types by different systems.',
    },
    {
      line: 4,
      what: 'Keeps only content marked as suitable for children.',
      why: 'The question asks for kid-friendly titles only.',
      how: 'Monsoon Heist has kids_content \'N\' and is removed.',
      alternatives: "kids_content in ('Y') is the same; a boolean column would let you write just kids_content.",
      tradeoff: 'Comparing to a literal is clear; it depends on the data always using upper-case Y.',
      when: 'Filtering by a flag stored as a character.',
    },
    {
      line: 5,
      what: 'Keeps only films, dropping series.',
      why: 'The question asks for movies, and kid-friendly series are a separate kind of content.',
      how: 'Comet Kids is a kids series and is removed even though it was shown in June.',
      alternatives: "content_type <> 'Series' would wrongly let in any third kind of content added later.",
      tradeoff: 'Testing for the wanted value is safer than excluding the unwanted one.',
      when: 'Filtering by a category column.',
    },
    {
      line: 6,
      what: 'Keeps showings on or after 1 June 2020.',
      why: 'June starts on the 1st, which must be included.',
      how: 'Paper Boats on 2020-05-22 fails this test; Jungle Drums on 2020-06-04 passes.',
      alternatives: "to_char(p.program_date, 'YYYY-MM') = '2020-06' tests the month in one expression.",
      tradeoff: 'A range on the bare column can use an index; to_char has to format every row.',
      when: 'Any “during this month” filter.',
    },
    {
      line: 7,
      what: 'Keeps showings strictly before 1 July 2020.',
      why: 'A half-open range [June 1, July 1) covers all of June, including the 30th, without naming the last day.',
      how: 'A showing on 2020-06-30 passes and one on 2020-07-01 fails.',
      alternatives: "<= '2020-06-30' works for a date column but would lose evening showings if the column held timestamps.",
      tradeoff: 'The exclusive end works for dates and timestamps alike and never needs month lengths.',
      when: 'Every date range that is a whole month, quarter or year.',
    },
  ],
  alternatives: [
    {
      name: 'Month test with to_char',
      sql: `select distinct c.title
from tv_program p
join content c on c.content_id = p.content_id::text
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and to_char(p.program_date, 'YYYY-MM') = '2020-06';`,
      verdict: 'equivalent',
      explanation: "to_char formats each date as year and month, the PostgreSQL version of MySQL’s DATE_FORMAT(d, '%Y-%m').",
      readability: 'Names the month in one readable string.',
      performance: 'Formats every row and cannot use a plain index on program_date.',
      prefer: 'The range on large schedules; to_char is fine for small ones.',
    },
    {
      name: 'EXISTS instead of DISTINCT',
      sql: `select c.title
from content c
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and exists (
    select 1 from tv_program p
    where p.content_id::text = c.content_id
      and p.program_date >= '2020-06-01' and p.program_date < '2020-07-01'
  );`,
      verdict: 'equivalent',
      explanation: 'Each catalogue entry is tested once for at least one June showing, so no duplicates arise and DISTINCT is not needed.',
      readability: 'Says “movies that were shown at least once in June” directly.',
      performance: 'Stops at the first June showing of each movie instead of joining all of them.',
      prefer: 'EXISTS when duplicates come only from the join; DISTINCT when the shape is a simple join.',
    },
  ],
  debugging: [
    {
      name: 'Comparing an integer with text',
      sql: `select distinct c.title
from tv_program p
join content c on c.content_id = p.content_id
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and p.program_date >= '2020-06-01'
  and p.program_date < '2020-07-01';`,
      errorPattern: 'operator does not exist: text = integer',
      what: 'PostgreSQL refuses the statement.',
      where: 'The ON clause compares content.content_id (text) with tv_program.content_id (integer).',
      why: 'MySQL silently converts one side; PostgreSQL has no = operator between text and integer and will not guess.',
      diagnose: 'The error names the two types it could not compare.',
      fix: 'Cast one side explicitly: p.content_id::text.',
      prevent: 'Check the types of both join columns before writing the ON clause.',
    },
    {
      name: 'Month without the year',
      sql: `select distinct c.title
from tv_program p
join content c on c.content_id = p.content_id::text
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and extract(month from p.program_date) = 6;`,
      errorPattern: null,
      differsOn: ['month-edges'],
      what: 'No error, but a June showing from another year is included.',
      where: 'The date test only checks the month.',
      why: 'extract(month …) = 6 is true for June of every year, so Moon Cart from June 2021 slips in.',
      diagnose: 'Look at the program_date of each result row: one is in 2021.',
      fix: 'Test the year too, or use the date range.',
      prevent: 'A month is only a period once it is paired with a year.',
    },
    {
      name: 'Forgetting DISTINCT',
      sql: `select c.title
from tv_program p
join content c on c.content_id = p.content_id::text
where c.kids_content = 'Y'
  and c.content_type = 'Movies'
  and p.program_date >= '2020-06-01'
  and p.program_date < '2020-07-01';`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Jungle Drums is listed twice.',
      where: 'The SELECT has no DISTINCT.',
      why: 'The join produces one row per showing, and Jungle Drums was shown on two days in June.',
      diagnose: 'Count the rows per title: any title with more than one is a repeat showing.',
      fix: 'Add DISTINCT, or use EXISTS.',
      prevent: 'When you join to an event table but report things, ask whether one thing can have many events.',
    },
  ],
  experiments: [
    {
      name: 'Monsoon Heist is re-rated for children',
      hypothesis: 'Changing its rating to Y adds it to the June list, because it was shown on 2020-06-11.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update content set kids_content = 'Y' where content_id = '3'"],
      changesResult: true,
      why: 'The movie now passes the kids filter, and its showing was already inside June.',
      conclusion: 'The catalogue flags decide what qualifies; the schedule decides when.',
    },
    {
      name: 'Jungle Drums is shown a third time',
      hypothesis: 'Another June showing of a movie already in the list should not change the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into tv_program (program_date, content_id, channel) values ('2020-06-28', 1, 'Toon Tara')"],
      changesResult: false,
      why: 'The join now has three rows for Jungle Drums, but DISTINCT still reports the title once.',
      conclusion: 'DISTINCT makes the answer depend on whether a movie was shown, not how often.',
    },
  ],
  teaching: {
    scenario: 'A regional cable network is preparing a parents’ newsletter and wants the list of children’s films it broadcast during June 2020.',
    statement: "Return the distinct title of every content item that is kid-friendly (kids_content = 'Y'), is a movie (content_type = 'Movies'), and was shown at least once in June 2020. Any order is accepted.",
    objective: 'Join an event table to a catalogue, filter both sides, restrict to a calendar month and remove duplicate titles.',
    assumptions: ['June 2020 means 2020-06-01 to 2020-06-30 inclusive.', "content_type uses exactly 'Movies' for films and kids_content exactly 'Y' or 'N'.", 'Every scheduled content id exists in the catalogue.'],
    intuition: 'Each showing points at a catalogue entry. Keep showings in June 2020 whose entry is a children’s movie, then list each title once.',
    construction: ['Start from tv_program.', 'Join content, casting the integer id to text.', 'Filter kids_content and content_type.', 'Restrict program_date to June 2020 with a half-open range.', 'Remove duplicates with DISTINCT.'],
    processing: 'FROM tv_program → JOIN content → WHERE (kids, movie, June 2020) → SELECT title → DISTINCT.',
    complexity: 'One hash join and one de-duplication: about O(p + c) for p showings and c catalogue rows.',
    mistakes: ['Comparing integer and text ids without a cast.', 'Testing the month without the year.', 'Forgetting DISTINCT when a movie is shown several times.'],
    hints: ['How many rows does the join produce for a movie shown twice?', 'Which date is the first one that is not in June?'],
    edgeCases: ['Showings on 1 and 30 June count.', 'Showings on 31 May and 1 July do not.', 'June of another year does not count.', 'Kid-friendly series are excluded.', 'No qualifying movie: empty.'],
    postgresNotes: ["MySQL’s DATE_FORMAT(d, '%Y-%m') becomes to_char(d, 'YYYY-MM'), and MONTH(d)/YEAR(d) become EXTRACT.", "MySQL’s ENUM('Y','N') column becomes text here (or a CHECK constraint, or a PostgreSQL enum type).", 'MySQL compares a number with a string by converting; PostgreSQL needs an explicit cast such as ::text.', 'Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case.'],
    practice: 'Also return how many times each title was shown in June 2020, using GROUP BY instead of DISTINCT.',
  },
};
