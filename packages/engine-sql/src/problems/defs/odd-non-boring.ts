import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id, title, blurb, rating
from films
where id % 2 = 1
  and blurb <> 'boring'
order by rating desc;`;

export const oddNonBoring: SqlProblemDef = {
  id: 'odd-non-boring',
  title: 'Odd-numbered films that are not boring',
  catalogueIds: ['lc620'],
  interpreted: true,
  area: 8,
  concepts: ['AND', 'the % operator', '<> with text', 'ORDER BY … DESC'],
  tables: [
    {
      name: 'films',
      meaning: 'One row per film shown at a campus film club.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Screening number.' },
        { name: 'title', type: 'text', meaning: 'The film’s title.' },
        { name: 'blurb', type: 'text', meaning: 'A one-word verdict from the club’s notes.' },
        { name: 'rating', type: 'numeric(3,1)', meaning: 'Average member rating out of 10.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Odd and even ids mixed, one odd film marked boring, ratings out of order in the table.',
      rows: {
        films: [
          [1, 'Monsoon Tide', 'gripping', 8.1],
          [2, 'Paper Kites', 'gentle', 7.4],
          [3, 'Night Market', 'boring', 5.2],
          [4, 'Salt Road', 'tense', 8.6],
          [5, 'The Long Shift', 'funny', 7.9],
          [7, 'Glass Orchard', 'moving', 8.9],
        ],
      },
    },
    {
      id: 'case-matters',
      name: 'A verdict in capitals',
      why: '“Boring” with a capital B is not equal to “boring”: text comparison is exact, so film 9 counts as not boring. Whether that is right is a question about the data, not about SQL.',
      rows: {
        films: [
          [9, 'Quiet Rooms', 'Boring', 4.0],
          [11, 'Stray Notes', 'boring', 3.1],
        ],
      },
    },
    {
      id: 'all-even',
      name: 'Only even ids',
      why: 'No odd id at all, so the answer is empty whatever the verdicts are.',
      rows: {
        films: [
          [2, 'Paper Kites', 'gentle', 7.4],
          [4, 'Salt Road', 'tense', 8.6],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'title', 'blurb', 'rating'],
      rows: [
        [7, 'Glass Orchard', 'moving', '8.9'],
        [1, 'Monsoon Tide', 'gripping', '8.1'],
        [5, 'The Long Shift', 'funny', '7.9'],
      ],
    },
    'case-matters': { columns: ['id', 'title', 'blurb', 'rating'], rows: [[9, 'Quiet Rooms', 'Boring', '4.0']] },
    'all-even': { columns: ['id', 'title', 'blurb', 'rating'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns all four columns of each qualifying film: id, title, blurb and rating.',
      why: 'The club wants the full entry for each film — which film, its one-word verdict and the rating that orders them.',
      how: 'Columns come back in the order listed, which here is the table’s own order. `rating` is numeric(3,1), and PostgreSQL returns it exactly as stored, such as 8.9 — not a floating-point approximation.',
      alternatives: '`select *` returns the same four columns in the same order, because the table has exactly these four; it would silently change if a column were ever added.',
      tradeoff: 'Naming the columns keeps the output shape fixed when the table grows; `select *` is shorter but couples the answer to the table definition.',
      when: 'Any filtered list a person will read.',
    },
    {
      line: 2,
      what: 'Reads every row of the films table.',
      why: 'All three facts — id, blurb and rating — are on each film’s own row.',
      how: 'Produces every film for WHERE to judge.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single-table query: nothing to join, nothing to duplicate.',
      when: 'Whenever every fact a filter needs sits on one table’s rows.',
    },
    {
      line: 3,
      what: 'Keeps films with an odd id.',
      why: 'The club only reviews odd-numbered screenings this term.',
      how: '`%` is the remainder after division. An odd number leaves remainder 1 when divided by 2, so `id % 2 = 1` is true for 1, 3, 5, 7.',
      alternatives: '`mod(id, 2) = 1` is the same function. `id % 2 <> 0` is also correct and stays correct for negative ids, where `%` gives −1.',
      tradeoff: '`= 1` reads as “odd” at a glance; `<> 0` is safer if ids could ever be negative. Here ids are positive.',
      when: 'Selecting every second row by a number, or splitting work by parity.',
    },
    {
      line: 4,
      what: '…and whose blurb is not exactly the word boring.',
      why: 'The second condition: boring films are skipped.',
      how: 'AND needs both tests TRUE. Text comparison is exact and case-sensitive, so `\'Boring\'` is not equal to `\'boring\'` and survives.',
      alternatives: '`lower(blurb) <> \'boring\'` ignores case; `blurb not like \'%boring%\'` catches “boring-ish” too.',
      tradeoff: 'Exact comparison does what the data says; folding case is right only if the data’s capitals mean nothing — a decision about the data to make on purpose.',
      when: 'Comparing text values that come from a fixed vocabulary.',
    },
    {
      line: 5,
      what: 'Sorts by rating from highest to lowest and ends the statement.',
      why: 'The club wants the best-rated first.',
      how: '`desc` reverses the default ascending order. Ties would come back in an undefined order; adding `, id` would fix that.',
      alternatives: '`order by rating desc, id` for a fully determined order; `order by 3 desc` sorts by the third output column.',
      tradeoff: 'Ordinal positions break silently when the SELECT list changes; names do not.',
      when: 'Rankings and “top first” lists.',
    },
  ],
  alternatives: [
    {
      name: 'mod() and NOT',
      sql: `select id, title, blurb, rating
from films
where mod(id, 2) = 1
  and not (blurb = 'boring')
order by rating desc;`,
      verdict: 'equivalent',
      explanation: 'mod() is the function form of %, and NOT (a = b) is a <> b when neither side is NULL — which holds here because blurb is never NULL.',
      readability: 'Slightly longer; some readers find mod() clearer than %.',
      performance: 'Identical.',
      prefer: 'Either; the reference is the shorter.',
    },
    {
      name: 'Case-insensitive comparison',
      sql: `select id, title, blurb, rating
from films
where id % 2 = 1
  and lower(blurb) <> 'boring'
order by rating desc;`,
      verdict: 'differs',
      differsOn: ['case-matters'],
      explanation: 'Folds “Boring” to “boring” and drops film 9. Which answer is right depends on what a capital letter means in the club’s notes — SQL cannot decide that.',
      readability: 'Clear about its intent.',
      performance: 'lower() runs on every row and would stop a plain index on blurb being used; irrelevant on these tables.',
      prefer: 'The reference matches the data as stored; this one if the notes are known to be inconsistent.',
    },
  ],
  debugging: [
    {
      name: 'Double quotes around text',
      sql: `select id, title, blurb, rating
from films
where blurb <> "boring";`,
      errorPattern: 'column "boring" does not exist',
      what: 'PostgreSQL looks for a column called boring.',
      where: 'The WHERE clause — `"boring"`.',
      why: 'In SQL, double quotes name an identifier (a table or column); text values use single quotes.',
      diagnose: 'A “column does not exist” error that names one of your VALUES is this.',
      fix: 'Use single quotes: `\'boring\'`.',
      prevent: 'Single quotes for values, double quotes only for names that need them.',
    },
    {
      name: 'Sorting the wrong way',
      sql: `select id, title, blurb, rating
from films
where id % 2 = 1
  and blurb <> 'boring'
order by rating;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the right films in the wrong order.',
      where: 'ORDER BY without DESC.',
      why: 'The default direction is ascending: lowest rating first.',
      diagnose: 'Look at the first row: is it the best-rated?',
      fix: 'Add `desc`.',
      prevent: 'State the direction explicitly whenever order is part of the answer.',
    },
  ],
  experiments: [
    {
      name: 'DESC or ASC?',
      hypothesis: 'Removing DESC reverses the order but keeps the same rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, title, blurb, rating
from films
where id % 2 = 1
  and blurb <> 'boring'
order by rating asc;`,
      why: 'ORDER BY changes only the order; WHERE alone decides which rows there are.',
      conclusion: 'Same three films, reversed. Order is a separate decision from selection.',
      changesResult: true,
    },
    {
      name: 'Odd or even?',
      hypothesis: 'Changing `= 1` to `= 0` selects the even screenings instead.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, title, blurb, rating
from films
where id % 2 = 0
  and blurb <> 'boring'
order by rating desc;`,
      why: 'Even numbers leave remainder 0.',
      conclusion: 'One character changes which half of the table you read.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A campus film club reviews only odd-numbered screenings this term and wants them ranked, skipping any marked boring.',
    statement: 'Return the id, title, blurb and rating of every film with an odd id whose blurb is not “boring”, best-rated first. Here the row order is part of the answer.',
    objective: 'Combine conditions with AND, use the remainder operator, compare text exactly, and sort descending.',
    assumptions: ['ids are positive.', 'blurb and rating are never NULL.', 'Text comparison is exact, as stored.'],
    intuition: 'Two independent tests per film — odd id, not boring — both must pass; then rank what is left.',
    construction: ['Select the four columns: id, title, blurb, rating.', 'Keep odd ids with `id % 2 = 1`.', 'Add `and blurb <> \'boring\'`.', 'Sort with `order by rating desc`.'],
    processing: 'Logically: FROM reads films → WHERE keeps rows where both tests are TRUE → SELECT returns four columns → ORDER BY sorts by rating, highest first.',
    complexity: 'One pass and a sort of the survivors: O(n + k log k).',
    mistakes: ['Double quotes around a text value.', 'Forgetting DESC.', 'Assuming text comparison ignores case.'],
    hints: ['How can arithmetic tell you whether a number is odd?', 'Do both conditions have to hold, or either?', 'Which direction does ORDER BY sort by default?'],
    edgeCases: ['Capitalised verdicts are different values.', 'No odd ids: empty result.', 'Equal ratings come back in an undefined order unless you add a tie-breaker.'],
    practice: 'Rank all films by rating, highest first, breaking ties by title, and show only the top three.',
  },
};
