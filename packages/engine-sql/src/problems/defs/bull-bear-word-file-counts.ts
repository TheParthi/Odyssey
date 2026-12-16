import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select 'bull' as word, count(*) as count
from files
where content ilike '% bull %'
union all
select 'bear' as word, count(*) as count
from files
where content ilike '% bear %';`;

export const bullBearWordFileCounts: SqlProblemDef = {
  id: 'bull-bear-word-file-counts',
  title: 'How many market notes say “bull” or “bear” as a word',
  catalogueIds: ['lc2738'],
  interpreted: false,
  area: 6,
  concepts: [
    'pattern matching with LIKE / ILIKE',
    'a whole word as “space, word, space”',
    'one fixed row per word with UNION ALL',
    'COUNT(*) without GROUP BY always returns a row',
  ],
  tables: [
    {
      name: 'files',
      meaning: 'Text notes written by a brokerage’s analysts, one row per saved file.',
      columns: [
        { name: 'file_name', type: 'varchar(60)', primaryKey: true, meaning: 'The name the note was saved under; unique.' },
        { name: 'content', type: 'text', meaning: 'The full text of the note, as one line.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five notes: “bull” appears as a spaced word in two of them and “bear” in three; one note mentions neither, and one has “bull” only at the very start, which does not count.',
      rows: {
        files: [
          ['copper_weekly.txt', 'the desk stayed bull on copper all week'],
          ['friday_wrap.txt', 'a bear market rally faded by friday'],
          ['open_debate.txt', 'bull and bear camps argued at the open'],
          ['spring_review.txt', 'traders who were bull in march turned bear in may'],
          ['rates_memo.txt', 'no clear view on rates today'],
        ],
      },
    },
    {
      id: 'near-misses',
      name: 'Near misses and capital letters',
      why: '“bullet”, “bears”, “bull.” and words at the start or end of a note do not count; “BULL” in capitals does, and a note that says “bear” twice counts once.',
      rows: {
        files: [
          ['deck_notes.txt', 'charts drawn with bullet points only'],
          ['zoo_trip.txt', 'two bears sat on the ledge'],
          ['short_take.txt', 'she stayed bull. nobody argued'],
          ['trend_end.txt', 'the trend now looks bull'],
          ['trend_start.txt', 'bear pressure eased after lunch'],
          ['margin_case.txt', 'the BULL case rests on margins'],
          ['two_calls.txt', 'one bear call and another bear call'],
        ],
      },
    },
    {
      id: 'no-files',
      name: 'No files',
      why: 'With no notes at all, both words must still be listed, each with a count of 0, because the answer always has exactly these two rows.',
      rows: { files: [] },
    },
  ],
  fixedRows: 2,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['word', 'count'],
      rows: [['bull', 2], ['bear', 3]],
    },
    'near-misses': {
      columns: ['word', 'count'],
      rows: [['bull', 1], ['bear', 1]],
    },
    'no-files': {
      columns: ['word', 'count'],
      rows: [['bull', 0], ['bear', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Builds the row for the word “bull”: the word itself and how many files contain it.',
      why: 'The answer has one row per word, so the word is written as a fixed text value beside its count.',
      how: 'In the sample, the files that pass the WHERE below are copper_weekly.txt and spring_review.txt, so count(*) gives 2.',
      alternatives: 'count(*) filter (where content ilike \'% bull %\') could produce the count in a single pass over files.',
      tradeoff: 'A literal plus count(*) is the plainest form; FILTER needs a different shape to produce two rows.',
      when: 'Whenever the categories of an answer are known in advance and each needs its own row.',
    },
    {
      line: 2,
      what: 'Reads every analyst note from the files table.',
      why: 'Each file is checked once, and count(*) then counts files, not occurrences.',
      how: 'All five sample notes are read; open_debate.txt is read but rejected for “bull” because the word starts the line.',
      alternatives: 'There is only one table, so no join is needed or possible here.',
      tradeoff: 'Scanning the table twice (once per word) is cheap for small tables and keeps each half simple.',
      when: 'Any count of rows that satisfy a text condition.',
    },
    {
      line: 3,
      what: 'Keeps only files that contain “bull” with a space directly before and after it.',
      why: 'Padding with spaces is how “standalone word” is defined: bullet, bull. and a word at either end fail.',
      how: '“stayed bull on” passes; “bull and bear” at the start has no space before bull and fails.',
      alternatives: "content ~* ' bull ' is the same test written as a case-insensitive regular expression.",
      tradeoff: 'ILIKE ignores letter case, matching MySQL’s default LIKE; plain LIKE would reject “BULL”.',
      when: 'Substring tests where the boundary characters are part of the rule.',
    },
    {
      line: 4,
      what: 'Stacks the “bear” row underneath the “bull” row.',
      why: 'Two independent single-row results must become one two-row answer.',
      how: 'The first half yields (bull, 2) and the second (bear, 3); UNION ALL appends them.',
      alternatives: 'UNION would also work here because the two rows can never be identical, but it adds a needless de-duplication.',
      tradeoff: 'UNION ALL skips the duplicate check, so it is cheaper and states the intent exactly.',
      when: 'Combining fixed categories that are each computed separately.',
    },
    {
      line: 5,
      what: 'Builds the row for the word “bear” with its count of files.',
      why: 'Same shape as line 1 so the two halves line up column by column.',
      how: 'In the sample, friday_wrap.txt, open_debate.txt and spring_review.txt pass, so count(*) gives 3.',
      alternatives: 'The aliases could be left off in the second half, since UNION takes column names from the first.',
      tradeoff: 'Repeating the aliases costs nothing and makes each half readable on its own.',
      when: 'Every branch of a UNION should produce the same columns in the same order.',
    },
    {
      line: 6,
      what: 'Reads the analyst notes again for the second word.',
      why: 'The second half is an independent query and needs its own FROM.',
      how: 'The same five sample files are read a second time.',
      alternatives: 'A single scan producing both counts as columns would need unpivoting to become rows.',
      tradeoff: 'Two scans are clearer than one scan plus an unpivot for a two-word list.',
      when: 'Small fixed category lists where clarity beats a single pass.',
    },
    {
      line: 7,
      what: 'Keeps files containing “bear” as a spaced word and ends the statement.',
      why: 'The same boundary rule applies: “bears” and a word at the line’s start must not count.',
      how: '“a bear market” passes; in the near-misses case “two bears sat” fails because of the s.',
      alternatives: "position(' bear ' in lower(content)) > 0 is another way to spell the same check.",
      tradeoff: 'ILIKE with % wildcards is short and familiar; position() avoids wildcard characters entirely.',
      when: 'Any whole-word search over free text.',
    },
  ],
  alternatives: [
    {
      name: 'Case-insensitive regular expressions',
      sql: `select 'bull' as word, count(*) as count
from files
where content ~* ' bull '
union all
select 'bear' as word, count(*) as count
from files
where content ~* ' bear ';`,
      verdict: 'equivalent',
      explanation: 'The pattern “ bull ” with the ~* operator finds the same spaced word, ignoring letter case, exactly like ILIKE with % on both sides.',
      readability: 'Short, but readers must know that ~* means “matches, case-insensitive”.',
      performance: 'About the same; regular expressions are slightly heavier than LIKE for a fixed string.',
      prefer: 'The regex form when the rule grows, e.g. to allow punctuation as a boundary.',
    },
    {
      name: 'Case-sensitive LIKE',
      sql: `select 'bull' as word, count(*) as count
from files
where content like '% bull %'
union all
select 'bear' as word, count(*) as count
from files
where content like '% bear %';`,
      verdict: 'differs',
      differsOn: ['near-misses'],
      explanation: 'In PostgreSQL LIKE is case-sensitive, so the note with “BULL” in capitals is no longer counted.',
      readability: 'Identical to the reference apart from one letter.',
      performance: 'The same.',
      prefer: 'The reference, which matches the source’s case-insensitive MySQL LIKE.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the spaces',
      sql: `select 'bull' as word, count(*) as count
from files
where content ilike '%bull%'
union all
select 'bear' as word, count(*) as count
from files
where content ilike '%bear%';`,
      errorPattern: null,
      differsOn: ['sample', 'near-misses'],
      what: 'No error, but counts are too high: bullet, bears, bull. and words at the edges all count.',
      where: "`'%bull%'` and `'%bear%'` in the WHERE clauses.",
      why: 'Without the spaces the pattern matches the letters anywhere, including inside longer words.',
      diagnose: 'Look at which files matched: “bullet points” should never be a bull call.',
      fix: "Use `'% bull %'` and `'% bear %'` so a space must sit on each side.",
      prevent: 'Write down the exact boundary rule before writing the pattern, and test it on a near miss.',
    },
    {
      name: 'MySQL REGEXP keyword',
      sql: `select 'bull' as word, count(*) as count
from files
where content regexp ' bull '
union all
select 'bear' as word, count(*) as count
from files
where content regexp ' bear ';`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses the statement with a syntax error.',
      where: '`content regexp \' bull \'`.',
      why: 'REGEXP / RLIKE are MySQL operators; PostgreSQL writes regular-expression matching as ~ (or ~* to ignore case).',
      diagnose: 'The error points at the word regexp.',
      fix: "Write `content ~* ' bull '` or `content ilike '% bull %'`.",
      prevent: 'Learn PostgreSQL’s pattern operators: LIKE, ILIKE, ~, ~*, SIMILAR TO.',
    },
  ],
  experiments: [
    {
      name: 'A new bullish note arrives',
      hypothesis: 'Adding a note that says “stayed bull into” raises the bull count from 2 to 3 and leaves bear alone.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into files (file_name, content) values ('close_note.txt', 'buyers stayed bull into the close')"],
      why: 'The new file has “ bull ” with spaces on both sides, so it passes the first WHERE only.',
      conclusion: 'Each half of the UNION counts independently; one file can move one row without touching the other.',
      changesResult: true,
    },
    {
      name: 'ILIKE versus LIKE on all-lower-case notes',
      hypothesis: 'Because every sample note is lower case, switching to case-sensitive LIKE changes nothing here.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select 'bull' as word, count(*) as count
from files
where content like '% bull %'
union all
select 'bear' as word, count(*) as count
from files
where content like '% bear %';`,
      why: 'Case sensitivity only matters when a note contains capitals, and none in the sample do.',
      conclusion: 'A query can be wrong on data you have not tried yet; the near-misses case is where LIKE and ILIKE part ways.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A brokerage keeps its analysts’ notes as text files. The research head wants to know how many notes take a bull stance and how many take a bear stance.',
    statement: 'Return two rows, one for the word bull and one for bear, each with the number of files whose content contains that word with a space immediately before and after it. Words that are part of longer words, followed by punctuation, or at the very start or end of the text do not count. Columns: word, count. Any order.',
    objective: 'Turn a whole-word rule into a LIKE pattern and produce a fixed list of categories, zeros included.',
    assumptions: [
      'Matching ignores letter case. In PostgreSQL that needs ILIKE; LIKE is case-sensitive.',
      'A file counts once per word no matter how many times the word appears in it.',
      'Only a space character counts as a boundary; punctuation does not.',
    ],
    intuition: 'A standalone word is the word with a space on each side, so the pattern is “anything, space, word, space, anything”. Count matching files once per word and stack the two counts.',
    construction: [
      'Write a query counting files where content ilike \'% bull %\'.',
      'Put the literal \'bull\' beside the count as the word column.',
      'Copy it for bear.',
      'Join the two with UNION ALL.',
    ],
    processing: 'Each half: FROM files → WHERE content ilike … → aggregate count(*) into one row → SELECT the literal and the count. UNION ALL then appends the bear row to the bull row.',
    complexity: 'Two scans of files, each testing a pattern on every note: O(n × length of text).',
    mistakes: [
      'Using %bull% without spaces, which also matches bullet and bulls.',
      'Grouping by a CASE expression, which drops a word whose count is 0.',
      'Using MySQL’s REGEXP keyword, which PostgreSQL does not have.',
    ],
    hints: [
      'What characters must sit on each side of the word?',
      'How do you make a row appear even when nothing matches?',
      'Does COUNT(*) without GROUP BY ever return zero rows?',
    ],
    edgeCases: [
      'A word at the start or end of the note: not counted.',
      'A word followed by a full stop: not counted.',
      'The word in capitals: counted, matching the source’s case-insensitive LIKE.',
      'The word twice in one file: the file counts once.',
      'No files: both words with 0.',
    ],
    postgresNotes: [
      'MySQL’s REGEXP / RLIKE become ~ (case-sensitive) or ~* (case-insensitive) in PostgreSQL.',
      'LIKE is case-sensitive in PostgreSQL but not under MySQL’s default collation; ILIKE gives the MySQL behaviour.',
      'An alias like count needs no quotes in PostgreSQL because count is not a reserved word there.',
    ],
    practice: 'Extend the report with a third word, “flat”, and decide whether to add another UNION ALL branch or rewrite the query around a list of words.',
  },
};
