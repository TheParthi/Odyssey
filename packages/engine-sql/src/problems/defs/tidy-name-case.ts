import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id,
       upper(left(name, 1)) || lower(substring(name from 2)) as name
from users
order by user_id;`;

export const tidyNameCase: SqlProblemDef = {
  id: 'tidy-name-case',
  title: 'Fix the capitalisation of names',
  catalogueIds: ['lc1667'],
  interpreted: false,
  area: 5,
  concepts: ['UPPER and LOWER', 'LEFT and SUBSTRING … FROM', 'joining text with ||', 'INITCAP and where it differs'],
  tables: [
    {
      name: 'users',
      meaning: 'Sign-ups to a library’s reading challenge. People typed their names with random capital letters.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Sign-up number.' },
        { name: 'name', type: 'text', meaning: 'A single name made only of English letters, in any mix of cases.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Each name gets a capital first letter and lower case for the rest, whatever was typed: dEVIKA → Devika, oluwaseun → Oluwaseun.',
      rows: {
        users: [
          [3, 'oluwaseun'],
          [1, 'dEVIKA'],
          [2, 'Marco'],
        ],
      },
    },
    {
      id: 'short-and-shouted',
      name: 'One letter and all capitals',
      why: 'A one-letter name has nothing after its first letter; an all-capital name must lose its other capitals.',
      rows: {
        users: [
          [7, 'q'],
          [8, 'ZOYA'],
          [9, 'lI'],
        ],
      },
    },
    {
      id: 'no-users',
      name: 'Nobody signed up',
      why: 'An empty table gives an empty answer.',
      rows: { users: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'name'],
      rows: [[1, 'Devika'], [2, 'Marco'], [3, 'Oluwaseun']],
    },
    'short-and-shouted': {
      columns: ['user_id', 'name'],
      rows: [[7, 'Q'], [8, 'Zoya'], [9, 'Li']],
    },
    'no-users': {
      columns: ['user_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each sign-up number.',
      why: 'The answer keeps the number next to the fixed name.',
      how: 'user_id is passed through unchanged.',
      alternatives: 'There is no other identifier in this table.',
      tradeoff: 'Keeping the key makes the output easy to match back.',
      when: 'Cleaning a column while keeping its row’s key.',
    },
    {
      line: 2,
      what: 'Builds the tidy name: the first letter in upper case, the rest in lower case.',
      why: 'The question wants exactly that shape, whatever the original capitals were.',
      how: "left(name, 1) is the first letter; substring(name from 2) is everything after it; || joins them. dEVIKA → 'D' || 'evika'.",
      alternatives: 'initcap(name) gives the same result for single words of letters only.',
      tradeoff: 'The explicit version states the rule; initcap would also capitalise after spaces or hyphens.',
      when: 'Normalising the case of names, codes or labels.',
    },
    {
      line: 3,
      what: 'Reads every sign-up in the table.',
      why: 'Every name is fixed; none are filtered out.',
      how: 'Three sign-ups in the sample.',
      alternatives: 'No join or filter is needed.',
      tradeoff: 'A plain projection is all this needs.',
      when: 'Transforming every row of a table.',
    },
    {
      line: 4,
      what: 'Lists the rows by sign-up number and ends the statement.',
      why: 'The result must be ordered by user_id.',
      how: 'The sample’s rows are stored 3, 1, 2 and come out 1, 2, 3.',
      alternatives: 'Ordering by the new name would sort alphabetically instead.',
      tradeoff: 'The question asks for user_id order.',
      when: 'Presenting a cleaned list in key order.',
    },
  ],
  alternatives: [
    {
      name: 'INITCAP',
      sql: `select user_id, initcap(name) as name
from users
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'initcap capitalises the first letter of each word and lowers the rest; these names are single words of letters, so the results agree.',
      readability: 'Shortest.',
      performance: 'Same.',
      prefer: 'The explicit version if names could contain spaces or hyphens: initcap turns mary-ann into Mary-Ann.',
    },
    {
      name: 'Upper first letter only',
      sql: `select user_id,
       upper(left(name, 1)) || substring(name from 2) as name
from users
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'short-and-shouted'],
      explanation: 'The rest of the name keeps its random capitals: dEVIKA becomes DEVIKA.',
      readability: 'Looks nearly the same.',
      performance: 'Same.',
      prefer: 'The reference: lower the rest as well.',
    },
  ],
  debugging: [
    {
      name: 'Substring from position 1',
      sql: `select user_id,
       upper(left(name, 1)) || lower(substring(name from 1)) as name
from users
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'short-and-shouted'],
      what: 'No error; the first letter appears twice: Ddevika.',
      where: '`substring(name from 1)`.',
      why: 'Positions start at 1, so from 1 is the whole name, including the letter already used.',
      diagnose: 'Every name is one letter longer than it should be.',
      fix: 'Start the rest at position 2.',
      prevent: 'Remember that SQL text positions count from 1.',
    },
    {
      name: 'MySQL’s UCASE and LCASE',
      sql: `select user_id,
       ucase(left(name, 1)) || lcase(substring(name from 2)) as name
from users;`,
      errorPattern: 'function ucase\\(text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ucase(…)`.',
      why: 'UCASE and LCASE are MySQL synonyms; PostgreSQL has only UPPER and LOWER.',
      diagnose: 'A “function ucase(text) does not exist” error.',
      fix: 'Use upper(…) and lower(…).',
      prevent: 'Prefer the standard names UPPER and LOWER everywhere.',
    },
  ],
  experiments: [
    {
      name: 'A double-barrelled name',
      hypothesis: 'For mARY-ann, the reference gives Mary-ann but initcap gives Mary-Ann.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id, initcap(name) as name
from users
order by user_id;`,
      dataChange: ["insert into users (user_id, name) values (4, 'mARY-ann')"],
      why: 'initcap starts a new word after any non-letter, so the a after the hyphen is capitalised.',
      conclusion: 'initcap and the explicit rule agree only while names are single words of letters.',
      changesResult: true,
    },
    {
      name: 'Show the two pieces',
      hypothesis: 'Selecting the first letter and the rest separately shows what is joined.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id, left(name, 1) as first_letter, substring(name from 2) as rest
from users
order by user_id;`,
      why: 'dEVIKA splits into d and EVIKA; upper and lower then fix each piece.',
      conclusion: 'Split, fix each part, join: a pattern for many text clean-ups.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A library’s reading-challenge form let people type their names in any case. Certificates need each name with only its first letter capitalised.',
    statement: 'Return user_id and name, where name has its first letter in upper case and all other letters in lower case, ordered by user_id.',
    objective: 'Split text into its first character and the rest, change the case of each, and join them again.',
    assumptions: ['Names contain only English letters, no spaces or hyphens.', 'Every name has at least one letter.'],
    intuition: 'Upper-case the first letter, lower-case everything after it, glue them together.',
    construction: ['Take left(name, 1) and upper it.', 'Take substring(name from 2) and lower it.', 'Join with ||.', 'Order by user_id.'],
    processing: 'FROM users → SELECT computes the new name per row → ORDER BY user_id.',
    complexity: 'Constant work per character: O(total length of the names), plus the sort.',
    mistakes: ['Forgetting to lower the rest.', 'Starting the rest at position 1.', 'MySQL’s UCASE/LCASE in PostgreSQL.'],
    hints: ['Which function gives the first character?', 'Where does the rest of the name start?', 'What must happen to the rest?'],
    edgeCases: ['A one-letter name.', 'A name already in the right form.', 'An all-capital name.', 'No rows: empty.'],
    postgresNotes: ['MySQL’s CONCAT also works in PostgreSQL, and || is the standard operator; MySQL treats || as OR unless PIPES_AS_CONCAT is set.', 'MySQL’s UCASE/LCASE become UPPER/LOWER.'],
    practice: 'Fix full names with a space between first and last name, capitalising both parts.',
  },
};
