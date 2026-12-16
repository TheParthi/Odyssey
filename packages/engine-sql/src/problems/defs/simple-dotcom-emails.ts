import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id, email
from users
where email ~ '^[A-Za-z0-9_]+@[A-Za-z]+\\.com$'
order by user_id;`;

export const simpleDotcomEmails: SqlProblemDef = {
  id: 'simple-dotcom-emails',
  title: 'Emails in the simple .com format',
  catalogueIds: ['lc3436'],
  interpreted: false,
  area: 6,
  concepts: ['an anchored regular expression', '+ means “at least one”', 'a character class without the dot', 'exactly one @ follows from the classes'],
  tables: [
    {
      name: 'users',
      meaning: 'Accounts on a newsletter list, with the email address each person entered.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Account number.' },
        { name: 'email', type: 'text', meaning: 'Email address as entered; may be malformed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'kavya_92@postbox.com and LEE@quill.com are valid. sam.wu has a dot before the @, and nadia@inbox.org does not end in .com.',
      rows: {
        users: [
          [1, 'kavya_92@postbox.com'],
          [2, 'sam.wu@postbox.com'],
          [3, 'LEE@quill.com'],
          [4, 'nadia@inbox.org'],
        ],
      },
    },
    {
      id: 'near-misses',
      name: 'Near misses',
      why: 'Only zed@mail.com is valid. The others have two @ signs, an empty name, a digit in the domain, a dotted domain, or a .co ending.',
      rows: {
        users: [
          [10, 'zed@mail.com'],
          [11, 'a@b@mail.com'],
          [12, '@mail.com'],
          [13, 'max@mail2.com'],
          [14, 'joy@news.mail.com'],
          [15, 'ola@mail.co'],
        ],
      },
    },
    {
      id: 'none-valid',
      name: 'No valid address',
      why: 'Neither address fits the format, so the answer is empty.',
      rows: {
        users: [
          [20, 'pat@mailcom'],
          [21, 'rae-k@mail.com'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'email'],
      rows: [[1, 'kavya_92@postbox.com'], [3, 'LEE@quill.com']],
    },
    'near-misses': {
      columns: ['user_id', 'email'],
      rows: [[10, 'zed@mail.com']],
    },
    'none-valid': {
      columns: ['user_id', 'email'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the account number and address of each valid account.',
      why: 'The question asks for both columns.',
      how: 'Only rows that pass the pattern below are returned.',
      alternatives: '`select *` gives the same two columns.',
      tradeoff: 'Naming columns keeps the output stable.',
      when: 'Listing rows that pass a format check.',
    },
    {
      line: 2,
      what: 'Reads every account on the list.',
      why: 'Each address is checked one by one.',
      how: 'Four accounts in the sample.',
      alternatives: 'No join is needed: the address is in the row.',
      tradeoff: 'A single-table filter is as simple as it gets.',
      when: 'Validating a column in place.',
    },
    {
      line: 3,
      what: 'Keeps an address only if all of it has the shape name@domain.com.',
      why: 'The name may use letters, digits and underscores; the domain only letters; the ending must be .com.',
      how: '^…$ cover the whole text; [A-Za-z0-9_]+ is one or more name characters; @ appears once because neither class contains it; [A-Za-z]+ is the domain; \\.com is a literal dot then com.',
      alternatives: "A split_part check on '@' plus separate LIKE tests would be longer and easy to get wrong.",
      tradeoff: 'One regex states the whole rule; it must be read carefully.',
      when: 'Format checks for codes, emails and identifiers.',
    },
    {
      line: 4,
      what: 'Lists accounts by number and ends the statement.',
      why: 'The result must be ordered by user_id.',
      how: 'Valid rows appear in ascending account order.',
      alternatives: 'Ordering by email would sort alphabetically.',
      tradeoff: 'The requested order is user_id.',
      when: 'Presenting a filtered list in key order.',
    },
  ],
  alternatives: [
    {
      name: 'Shorthand \\w for the name',
      sql: `select user_id, email
from users
where email ~ '^\\w+@[A-Za-z]+\\.com$'
order by user_id;`,
      verdict: 'equivalent',
      explanation: '\\w means letter, digit or underscore — the same set as [A-Za-z0-9_] for these English addresses.',
      readability: 'Shorter, if \\w is familiar.',
      performance: 'Same.',
      prefer: 'The explicit class when accented letters could appear, because \\w also accepts them.',
    },
    {
      name: 'Without the anchors',
      sql: `select user_id, email
from users
where email ~ '[A-Za-z0-9_]+@[A-Za-z]+\\.com'
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'near-misses', 'none-valid'],
      explanation: 'The pattern only has to appear somewhere, so sam.wu (wu@postbox.com inside it), a@b@mail.com, joy@news.mail.com and rae-k@mail.com pass.',
      readability: 'Looks the same.',
      performance: 'Same.',
      prefer: 'The reference: anchor both ends.',
    },
  ],
  debugging: [
    {
      name: 'LIKE with % for each part',
      sql: `select user_id, email
from users
where email like '%@%.com'
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'near-misses', 'none-valid'],
      what: 'No error; dots, dashes, extra @ signs and digits are all accepted.',
      where: 'Each % matches any characters at all.',
      why: 'LIKE has no character classes, so it cannot restrict what the name or domain contain.',
      diagnose: 'Addresses such as sam.wu@postbox.com and a@b@mail.com appear.',
      fix: 'Use an anchored regular expression with explicit classes.',
      prevent: 'If a rule says “only these characters”, LIKE is not enough.',
    },
    {
      name: 'MySQL’s RLIKE',
      sql: `select user_id, email
from users
where email rlike '^[A-Za-z0-9_]+@[A-Za-z]+[.]com$';`,
      errorPattern: 'syntax error at or near "rlike"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The word `rlike`.',
      why: 'RLIKE is a MySQL synonym for REGEXP; PostgreSQL uses ~.',
      diagnose: 'A syntax error at rlike.',
      fix: 'Replace `rlike` with `~`.',
      prevent: 'Use ~ for regex matches in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Allow dots in the name',
      hypothesis: 'Adding a dot to the name class lets sam.wu through.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id, email
from users
where email ~ '^[A-Za-z0-9_.]+@[A-Za-z]+\\.com$'
order by user_id;`,
      why: 'Inside brackets a dot is a literal dot, so sam.wu now matches the name part.',
      conclusion: 'Each character class is the exact list of what a part may contain.',
      changesResult: true,
    },
    {
      name: 'Nadia moves to .com',
      hypothesis: 'Changing nadia@inbox.org to nadia@inbox.com makes account 4 valid.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update users set email = 'nadia@inbox.com' where user_id = 4"],
      why: 'The name and domain were already fine; only the ending was wrong.',
      conclusion: 'Every part of the pattern must match for the row to pass.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A newsletter tool can only send to addresses in a simple format. The list owner wants to see which addresses qualify.',
    statement: 'Return user_id and email for every account whose email has exactly one @, a non-empty part before it made only of letters, digits and underscores, a non-empty domain made only of letters, and ends in .com. Order by user_id.',
    objective: 'Express a full format rule as one anchored regular expression.',
    assumptions: ['Letters are English letters.', 'The .com ending is lower case.'],
    intuition: 'Describe the valid address from start to end: name characters, @, domain letters, .com — and nothing else.',
    construction: ['^ and $ for the whole text.', '[A-Za-z0-9_]+ for the name.', '@ then [A-Za-z]+ for the domain.', '\\.com for the ending.'],
    processing: 'FROM users → WHERE email ~ pattern for each row → SELECT → ORDER BY user_id.',
    complexity: 'One regex test per row: linear in the total length of the addresses.',
    mistakes: ['Forgetting the anchors.', 'Using LIKE.', 'An unescaped dot before com.', 'MySQL’s RLIKE.'],
    hints: ['Why does the pattern guarantee exactly one @?', 'What does + require?', 'Is a dot allowed in the domain?'],
    edgeCases: ['Two @ signs.', 'An empty name.', 'A dotted domain.', 'Nothing valid: empty.'],
    postgresNotes: ['MySQL’s REGEXP / RLIKE become ~ in PostgreSQL, and ~ is case-sensitive.'],
    practice: 'Also accept addresses ending in .org, and return which ending each valid address uses.',
  },
};
