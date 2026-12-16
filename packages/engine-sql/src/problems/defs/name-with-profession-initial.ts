import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select person_id,
       name || '(' || left(profession, 1) || ')' as name
from person
order by person_id desc;`;

export const nameWithProfessionInitial: SqlProblemDef = {
  id: 'name-with-profession-initial',
  title: 'Name followed by the profession’s initial',
  catalogueIds: ['lc2504'],
  interpreted: false,
  area: 5,
  concepts: ['string concatenation with ||', 'LEFT takes the first characters', 'an output column that reuses an input name', 'ORDER BY … DESC'],
  tables: [
    {
      name: 'person',
      meaning: 'People registered with a community volunteering agency; one row per person.',
      columns: [
        { name: 'person_id', type: 'integer', primaryKey: true, meaning: 'Registration number, unique for each person.' },
        { name: 'name', type: 'text', meaning: 'The person’s name as they wrote it on the form.' },
        { name: 'profession', type: 'text', meaning: "Their profession: 'Doctor', 'Singer', 'Actor', 'Player', 'Engineer' or 'Lawyer'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four volunteers with four different professions; each name gains the capital initial of its profession in brackets, newest registration first.',
      rows: {
        person: [
          [4, 'Odette', 'Lawyer'],
          [7, 'Bram', 'Engineer'],
          [12, 'Yusra', 'Doctor'],
          [15, 'Kaito', 'Singer'],
        ],
      },
    },
    {
      id: 'odd-names-and-ids',
      name: 'Odd names and ids of different lengths',
      why: 'Ids 9, 10 and 100 must sort numerically in descending order; names with a space, an apostrophe or lower-case letters must be kept exactly as stored, and two people share one profession.',
      rows: {
        person: [
          [9, 'Mary Ann', 'Player'],
          [10, 'de Vries', 'Actor'],
          [100, "O'Neill", 'Player'],
          [2, 'li', 'Engineer'],
        ],
      },
    },
    {
      id: 'no-people',
      name: 'Nobody registered',
      why: 'With an empty person table there is nobody to label, so the answer is empty.',
      rows: { person: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['person_id', 'name'],
      rows: [[15, 'Kaito(S)'], [12, 'Yusra(D)'], [7, 'Bram(E)'], [4, 'Odette(L)']],
    },
    'odd-names-and-ids': {
      columns: ['person_id', 'name'],
      rows: [[100, 'O\'Neill(P)'], [10, 'de Vries(A)'], [9, 'Mary Ann(P)'], [2, 'li(E)']],
    },
    'no-people': {
      columns: ['person_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each person’s registration number as the first column.',
      why: 'The answer identifies every person by id next to the formatted label.',
      how: 'The sample’s ids 4, 7, 12 and 15 are all returned, one per row.',
      alternatives: 'Writing person.person_id is the same column, only longer to type.',
      tradeoff: 'With a single table no prefix is needed to know where the column comes from.',
      when: 'Every query that reports one row per entity.',
    },
    {
      line: 2,
      what: 'Builds the label: the name, an opening bracket, the profession’s first letter and a closing bracket.',
      why: 'The question asks for the name immediately followed by the profession’s initial in brackets, with no spaces.',
      how: "Yusra and Doctor become 'Yusra(D)'; Bram and Engineer become 'Bram(E)'.",
      alternatives: "concat(name, '(', left(profession, 1), ')') or format('%s(%s)', name, left(profession, 1)) give the same text.",
      tradeoff: '|| returns NULL if any part is NULL while concat skips NULLs; no column is NULL here, so both agree.',
      when: 'Building display labels from several columns.',
    },
    {
      line: 3,
      what: 'Reads every registered person.',
      why: 'Every person is reported, whatever their profession or name looks like.',
      how: 'The sample table has four people.',
      alternatives: 'No filter or join is needed because all the information sits in one table.',
      tradeoff: 'A plain scan is the cheapest possible plan for a whole-table report.',
      when: 'Formatting every row of a single table.',
    },
    {
      line: 4,
      what: 'Sorts the people from the highest registration number to the lowest, and ends the statement.',
      why: 'The question fixes the order: person_id descending.',
      how: 'The sample prints 15, 12, 7 and then 4.',
      alternatives: 'order by 1 desc refers to the first output column by position and sorts the same way.',
      tradeoff: 'Naming the column is clearer than a position, which breaks silently if columns move.',
      when: 'Any report whose required order is newest or largest first.',
    },
  ],
  alternatives: [
    {
      name: 'concat() and substr()',
      sql: `select person_id,
       concat(name, '(', substr(profession, 1, 1), ')') as name
from person
order by person_id desc;`,
      verdict: 'equivalent',
      explanation: 'concat joins its arguments like ||, and substr(profession, 1, 1) is the first character just like left(profession, 1).',
      readability: 'Familiar to anyone coming from MySQL, where CONCAT is the usual way.',
      performance: 'The same: a few string operations per row.',
      prefer: 'Either; concat is safer when a part may be NULL, || is shorter.',
    },
    {
      name: 'Ascending order',
      sql: `select person_id,
       name || '(' || left(profession, 1) || ')' as name
from person
order by person_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'odd-names-and-ids'],
      explanation: 'The labels are right but the rows come out lowest id first, and this problem asks for the opposite order.',
      readability: 'Looks identical apart from the missing DESC.',
      performance: 'The same.',
      prefer: 'The reference: the order is part of the answer.',
    },
  ],
  debugging: [
    {
      name: 'MySQL double-quoted strings',
      sql: `select person_id,
       concat(name, "(", substring(profession, 1, 1), ")") as name
from person
order by person_id desc;`,
      errorPattern: 'column "\\(" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The `"("` and `")"` arguments to concat.',
      why: 'PostgreSQL reads text in double quotes as a column name, so "(" is looked up as a column; MySQL treats it as a string.',
      diagnose: 'The error says column "(" does not exist.',
      fix: "Use single quotes: `'('` and `')'`.",
      prevent: 'In PostgreSQL, strings always go in single quotes.',
    },
    {
      name: 'A space before the bracket',
      sql: `select person_id,
       name || ' (' || left(profession, 1) || ')' as name
from person
order by person_id desc;`,
      errorPattern: null,
      differsOn: ['sample', 'odd-names-and-ids'],
      what: 'No error, but every label has a space the answer does not have.',
      where: "The `' ('` literal.",
      why: "The required format puts the bracket straight after the name: 'Yusra(D)', not 'Yusra (D)'.",
      diagnose: 'Compare one output label character by character with the expected one.',
      fix: "Use `'('` with no space.",
      prevent: 'Copy the exact output format, spaces included, before writing the concatenation.',
    },
  ],
  experiments: [
    {
      name: 'A new volunteer with a higher id',
      hypothesis: 'Registering person 20 as an Actor puts their label at the top of the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into person (person_id, name, profession) values (20, 'Ines', 'Actor')"],
      changesResult: true,
      why: "Descending order puts the largest id first, so 'Ines(A)' leads the answer.",
      conclusion: 'With DESC, new rows with higher ids always appear before the existing ones.',
    },
    {
      name: 'left() versus substr()',
      hypothesis: 'Taking the initial with substr(profession, 1, 1) gives exactly the same labels.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select person_id,
       name || '(' || substr(profession, 1, 1) || ')' as name
from person
order by person_id desc;`,
      changesResult: false,
      why: 'Both functions return the first character of the profession.',
      conclusion: 'Several string functions can express the same cut; choose the one that reads best.',
    },
  ],
  teaching: {
    scenario: 'A volunteering agency prints name badges that show each person’s name with the first letter of their profession in brackets, so organisers can spot a doctor or an engineer at a glance.',
    statement: 'Return person_id and name for every person, where name is the person’s name immediately followed by the first letter of their profession in parentheses, with no spaces, for example Ana(S) for a singer named Ana. Order the result by person_id from highest to lowest.',
    objective: 'Concatenate strings with ||, cut the first letter with LEFT, and sort descending.',
    assumptions: [
      'Professions are stored with a capital first letter, so the initial is already upper case.',
      'Names are kept exactly as stored, including spaces, apostrophes and lower case.',
    ],
    intuition: 'Each output row is the same row of person with a longer name: glue the name, “(”, the profession’s first character and “)” together, then sort by id descending.',
    construction: [
      'Read person.',
      'Take the first letter of profession with left(profession, 1).',
      'Concatenate name, ( , the letter and ) with ||, naming the result name.',
      'Order by person_id descending.',
    ],
    processing: 'FROM person → SELECT person_id and the concatenated label → ORDER BY person_id DESC.',
    complexity: 'One scan and a sort of n rows: O(n log n), dominated by the ORDER BY.',
    mistakes: [
      'Double-quoting the brackets, MySQL style.',
      'Adding a space before the bracket.',
      'Sorting ascending.',
    ],
    hints: [
      'Which PostgreSQL operator joins two strings?',
      'Which function returns the first n characters of a string?',
      'Which direction does the answer sort in?',
    ],
    edgeCases: [
      'Names with spaces or apostrophes.',
      'Ids with different numbers of digits (sorted as numbers).',
      'No people: empty.',
    ],
    postgresNotes: [
      'MySQL ENUM columns become text in PostgreSQL, optionally with a CHECK constraint or a CREATE TYPE … AS ENUM.',
      'PostgreSQL has both || and concat(); MySQL’s || means OR unless PIPES_AS_CONCAT is set.',
      'Double quotes are identifiers in PostgreSQL, so string literals need single quotes.',
    ],
    practice: 'Write the full profession in lower case instead of the initial, for example Ana(singer).',
  },
};
