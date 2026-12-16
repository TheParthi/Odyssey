import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id, name, mail
from users
where mail ~ '^[A-Za-z][A-Za-z0-9_.-]*@riverbank\\.org$'
order by user_id;`;

export const validMemberEmails: SqlProblemDef = {
  id: 'valid-member-emails',
  title: 'Members with a valid club email',
  catalogueIds: ['lc1517'],
  interpreted: false,
  area: 6,
  concepts: ['regular expressions with ~', 'anchors ^ and $', 'character classes', 'escaping the dot'],
  tables: [
    {
      name: 'users',
      meaning: 'Members of the Riverbank rowing club and the email address each one typed in.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'name', type: 'text', meaning: 'Member’s name.' },
        { name: 'mail', type: 'text', meaning: 'Email address as typed; it may be malformed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Neha and Tomás have valid addresses (letters, digits, dot, underscore and dash are allowed after the first letter). Ravi’s starts with a digit, Ines uses a #, and Kofi’s is on another domain.',
      rows: {
        users: [
          [1, 'Neha', 'neha.k@riverbank.org'],
          [2, 'Ravi', '9ravi@riverbank.org'],
          [3, 'Tomás', 'T_omas-22@riverbank.org'],
          [4, 'Ines', 'ines#rows@riverbank.org'],
          [5, 'Kofi', 'kofi@riverbank.com'],
        ],
      },
    },
    {
      id: 'lookalikes',
      name: 'Addresses that almost match',
      why: 'Only Ada is valid. The others fail on an unescaped dot (riverbankXorg), a missing end anchor (.org.uk), a leading dot, an upper-case domain and an empty prefix.',
      rows: {
        users: [
          [10, 'Ada', 'a@riverbank.org'],
          [11, 'Bo', 'bo@riverbankXorg'],
          [12, 'Cy', 'cy@riverbank.org.uk'],
          [13, 'Di', '.di@riverbank.org'],
          [14, 'Ed', 'ed@RIVERBANK.org'],
          [15, 'Fa', '@riverbank.org'],
        ],
      },
    },
    {
      id: 'none-valid',
      name: 'No valid address',
      why: 'Both addresses break a rule, so the answer is empty.',
      rows: {
        users: [
          [20, 'Gil', 'gil@riverbank'],
          [21, 'Hana', 'hana smith@riverbank.org'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'name', 'mail'],
      rows: [[1, 'Neha', 'neha.k@riverbank.org'], [3, 'Tomás', 'T_omas-22@riverbank.org']],
    },
    lookalikes: {
      columns: ['user_id', 'name', 'mail'],
      rows: [[10, 'Ada', 'a@riverbank.org']],
    },
    'none-valid': {
      columns: ['user_id', 'name', 'mail'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each valid member’s number, name and address.',
      why: 'The question asks for the whole member row.',
      how: 'Only rows that pass the WHERE test below are returned.',
      alternatives: '`select *` gives the same three columns here.',
      tradeoff: 'Naming columns keeps the output stable if the table grows.',
      when: 'Listing the rows that pass a validation rule.',
    },
    {
      line: 2,
      what: 'Reads every member of the club.',
      why: 'Each address is checked one by one.',
      how: 'Five members in the sample.',
      alternatives: 'No join is needed: the address is in the same row.',
      tradeoff: 'A single-table filter is as simple as it gets.',
      when: 'Validating a column in place.',
    },
    {
      line: 3,
      what: 'Keeps an address only if the whole of it matches the pattern.',
      why: 'A valid address starts with a letter, continues with letters, digits, _, . or -, and ends with exactly @riverbank.org.',
      how: '^ and $ pin the pattern to the start and end; [A-Za-z] is the first letter; [A-Za-z0-9_.-]* is the rest of the prefix; \\. is a literal dot.',
      alternatives: 'SIMILAR TO can express the same rule, but its syntax is less common.',
      tradeoff: '~ is case-sensitive, which the rule needs; ~* would also accept RIVERBANK.ORG.',
      when: 'Validating the shape of text: codes, emails, phone numbers.',
    },
    {
      line: 4,
      what: 'Lists members by number and ends the statement.',
      why: 'Any order is accepted; member number makes the result easy to check.',
      how: 'Sorts the surviving rows by user_id.',
      alternatives: 'Ordering by name is equally valid.',
      tradeoff: 'The key gives a stable, unique order.',
      when: 'Presenting a filtered list of rows.',
    },
  ],
  alternatives: [
    {
      name: 'SIMILAR TO',
      sql: `select user_id, name, mail
from users
where mail similar to '[A-Za-z][A-Za-z0-9\\_.-]*@riverbank[.]org'
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'SIMILAR TO always matches the whole string, so no anchors are needed; [.] is a literal dot and \\_ a literal underscore.',
      readability: 'Less familiar, and _ and % have special meanings inside it.',
      performance: 'PostgreSQL turns it into a regular expression anyway.',
      prefer: 'The ~ regex, which is more widely understood.',
    },
    {
      name: 'An unescaped dot and no end anchor',
      sql: `select user_id, name, mail
from users
where mail ~ '^[A-Za-z][A-Za-z0-9_.-]*@riverbank.org'
order by user_id;`,
      verdict: 'differs',
      differsOn: ['lookalikes'],
      explanation: 'The bare dot matches any character, so riverbankXorg passes, and without $ the address may continue (.org.uk).',
      readability: 'Looks almost identical.',
      performance: 'Same.',
      prefer: 'The reference: escape the dot and anchor both ends.',
    },
  ],
  debugging: [
    {
      name: 'LIKE for the domain only',
      sql: `select user_id, name, mail
from users
where mail like '%@riverbank.org'
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'lookalikes', 'none-valid'],
      what: 'No error; addresses with a bad first character, a space or a forbidden symbol are accepted.',
      where: 'The LIKE pattern only looks at the ending.',
      why: 'LIKE has no character classes, so it cannot check the prefix rules.',
      diagnose: 'Ravi’s 9ravi, Ines’s # address and Hana’s address with a space appear in the result.',
      fix: 'Use a regular expression that checks the prefix too.',
      prevent: 'Write down every part of the rule before choosing LIKE.',
    },
    {
      name: 'MySQL’s REGEXP keyword',
      sql: `select user_id, name, mail
from users
where mail regexp '^[A-Za-z][A-Za-z0-9_.-]*@riverbank[.]org$';`,
      errorPattern: 'syntax error at or near "regexp"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The word `regexp`.',
      why: 'REGEXP is MySQL’s operator; PostgreSQL uses ~ (and ~* to ignore case).',
      diagnose: 'A syntax error at the word regexp.',
      fix: 'Replace `regexp` with `~`.',
      prevent: 'Know PostgreSQL’s regex operators: ~, ~*, !~, !~*.',
    },
  ],
  experiments: [
    {
      name: 'Ignore letter case',
      hypothesis: 'Switching ~ to ~* lets Ed’s upper-case domain through.',
      caseId: 'lookalikes',
      before: REFERENCE,
      after: `select user_id, name, mail
from users
where mail ~* '^[A-Za-z][A-Za-z0-9_.-]*@riverbank\\.org$'
order by user_id;`,
      why: '~* compares without regard to case, so @RIVERBANK.org matches.',
      conclusion: 'Choose ~ or ~* deliberately: the rule here wants exact case.',
      changesResult: true,
    },
    {
      name: 'Ravi fixes his address',
      hypothesis: 'Changing 9ravi to ravi9 makes Ravi valid.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update users set mail = 'ravi9@riverbank.org' where user_id = 2"],
      why: 'Digits are allowed after the first letter, just not as the first character.',
      conclusion: 'The first-character rule is separate from the rest of the prefix.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A rowing club gives every member an address on riverbank.org, but members typed their addresses into a form by hand. The secretary wants the ones that are well formed.',
    statement: 'Return user_id, name and mail for every member whose mail is valid: the part before @ starts with a letter and contains only letters, digits, underscore, dot and dash, and the address ends with exactly @riverbank.org. Any order is accepted.',
    objective: 'Validate text with an anchored, case-sensitive regular expression.',
    assumptions: ['“Letter” means an unaccented English letter, upper or lower case.', 'The domain must be lower case, exactly as written.'],
    intuition: 'Describe the whole valid address as a pattern from first character to last and keep the rows that match it.',
    construction: ['Anchor at the start with ^.', 'One letter, then any number of allowed characters.', 'The literal @riverbank\\.org.', 'Anchor at the end with $.'],
    processing: 'FROM users → WHERE mail ~ pattern for each row → SELECT → ORDER BY.',
    complexity: 'One regex test per row: O(n × length of the address).',
    mistakes: ['An unescaped dot that matches any character.', 'Missing ^ or $.', 'Using LIKE, which cannot check character classes.', 'MySQL’s REGEXP keyword in PostgreSQL.'],
    hints: ['What does a bare . mean in a regex?', 'What stops extra text after .org?', 'Is the first character special?'],
    edgeCases: ['Empty prefix.', 'Prefix starting with a digit or a dot.', 'Upper-case domain.', 'Nothing valid: empty.'],
    postgresNotes: ['MySQL’s REGEXP / RLIKE become ~ in PostgreSQL; ~* ignores case.', 'MySQL’s REGEXP is case-insensitive for most collations; PostgreSQL’s ~ is case-sensitive.'],
    practice: 'Return the invalid members instead, with a column saying which rule they break first.',
  },
};
