import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id, name, email
from users
where email not like '%@gmail.com'
order by user_id;`;

export const usersOffGmail: SqlProblemDef = {
  id: 'users-off-gmail',
  title: 'Users whose email is not on one domain',
  catalogueIds: ['tuf74'],
  interpreted: false,
  area: 6,
  concepts: ['NOT LIKE with a leading %', 'matching the end of a string', 'why the @ belongs in the pattern', 'single quotes for strings'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per member of a language-exchange club, with the email address they signed up with.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The member.' },
        { name: 'name', type: 'text', meaning: 'The member’s name.' },
        { name: 'email', type: 'text', meaning: 'Their email address; never NULL.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two members use gmail.com and are left out; the other two use other providers and are listed.',
      rows: {
        users: [
          [1, 'Ines', 'ines@gmail.com'],
          [2, 'Tomas', 'tomas@posteo.de'],
          [3, 'Yuki', 'yuki@gmail.com'],
          [4, 'Amara', 'amara@fastmail.com'],
        ],
      },
    },
    {
      id: 'look-alikes',
      name: 'Addresses that only look like gmail',
      why: 'notgmail.com ends in “gmail.com” but not in “@gmail.com”, and gmail.co and gmail.com.br do not end in “@gmail.com” at all, so all three are listed; only the real gmail.com address is left out.',
      rows: {
        users: [
          [10, 'Bo', 'bo@notgmail.com'],
          [11, 'Lea', 'lea@gmail.co'],
          [12, 'Rui', 'rui@gmail.com.br'],
          [13, 'Sam', 'sam@gmail.com'],
        ],
      },
    },
    {
      id: 'all-gmail',
      name: 'Everyone on gmail.com',
      why: 'Every member uses gmail.com, so nobody is listed: an empty result.',
      rows: {
        users: [
          [20, 'Kai', 'kai@gmail.com'],
          [21, 'Noor', 'noor@gmail.com'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'name', 'email'],
      rows: [
        [2, 'Tomas', 'tomas@posteo.de'],
        [4, 'Amara', 'amara@fastmail.com'],
      ],
    },
    'look-alikes': {
      columns: ['user_id', 'name', 'email'],
      rows: [
        [10, 'Bo', 'bo@notgmail.com'],
        [11, 'Lea', 'lea@gmail.co'],
        [12, 'Rui', 'rui@gmail.com.br'],
      ],
    },
    'all-gmail': { columns: ['user_id', 'name', 'email'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each listed member’s id, name and email.',
      why: 'The report should show who the member is and which address put them on the list.',
      how: 'Three columns from users, in the order the question names them.',
      alternatives: 'Return only user_id if the list feeds another query rather than a person.',
      tradeoff: 'Showing the email lets a reader check each row by eye.',
      when: 'Listing the rows that pass a text rule.',
    },
    {
      line: 2,
      what: 'Reads every member of the club.',
      why: 'Each member is judged on their own address; no other table is needed.',
      how: 'All rows go to the WHERE on the next line.',
      alternatives: 'A separate column for the domain, filled when the member signs up, would make this a plain equality test.',
      tradeoff: 'Storing the domain is faster to filter but must be kept in step with the address.',
      when: 'A row filter on a single table.',
    },
    {
      line: 3,
      what: 'Keeps members whose address does not end with “@gmail.com”.',
      why: 'The club wants to know who signed up with any other provider.',
      how: 'In LIKE, % matches any run of characters, so \'%@gmail.com\' matches text that ends with @gmail.com; NOT LIKE keeps the rest. The @ stops bo@notgmail.com from matching.',
      alternatives: 'right(email, 10) <> \'@gmail.com\' tests the last ten characters directly; email !~ \'@gmail\\.com$\' uses a regular expression.',
      tradeoff: 'LIKE is portable and easy to read; a leading % means an ordinary index on email cannot help, so every row is checked.',
      when: 'Any “ends with” or “does not end with” test on text.',
    },
    {
      line: 4,
      what: 'Sorts the list by member id and ends the statement.',
      why: 'Any order is accepted; a sorted list is easier to check.',
      how: 'Applied to the rows the WHERE kept.',
      alternatives: 'Sort by email to group members of the same provider together.',
      tradeoff: 'Sorting by id is stable and cheap; sorting by provider needs the domain pulled out of the address.',
      when: 'Presenting a filtered list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Compare the last ten characters',
      sql: `select user_id, name, email
from users
where right(email, 10) <> '@gmail.com'
order by user_id;`,
      verdict: 'equivalent',
      explanation: '“@gmail.com” is ten characters long, so the address ends with it exactly when its last ten characters equal it.',
      readability: 'Exact, but the reader has to trust that 10 is the right length.',
      performance: 'One row at a time, like LIKE with a leading %.',
      prefer: 'The reference: the pattern says “ends with” without counting characters.',
    },
    {
      name: 'Leave the @ out of the pattern',
      sql: `select user_id, name, email
from users
where email not like '%gmail.com'
order by user_id;`,
      verdict: 'differs',
      differsOn: ['look-alikes'],
      explanation: 'Without the @, bo@notgmail.com also ends with “gmail.com” and is wrongly left out. The other datasets have no such address, so the two agree there.',
      readability: 'One character shorter and one case wrong.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'No wildcard in the pattern',
      sql: `select user_id, name, email
from users
where email not like '@gmail.com'
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'look-alikes', 'all-gmail'],
      what: 'No error; every member is listed, gmail users included.',
      where: 'Line 3: the pattern has no %.',
      why: 'Without a wildcard LIKE compares the whole text, and no address is exactly “@gmail.com”, so NOT LIKE is true for everyone.',
      diagnose: 'A filter that keeps every row is a hint that the pattern never matches.',
      fix: 'Write \'%@gmail.com\' so anything may come before the domain.',
      prevent: 'Say the rule in words (“anything, then @gmail.com”) and map “anything” to %.',
    },
    {
      name: 'Double quotes around the pattern',
      sql: `select user_id, name, email
from users
where email not like "%@gmail.com";`,
      errorPattern: 'column "%@gmail.com" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: the pattern is in double quotes.',
      why: 'In PostgreSQL double quotes name a column or table; text values take single quotes. (MySQL accepts both by default, which is where the habit comes from.)',
      diagnose: 'An error saying a “column” does not exist when you meant a piece of text.',
      fix: 'Use single quotes: \'%@gmail.com\'.',
      prevent: 'Single quotes for values, double quotes only for names.',
    },
  ],
  experiments: [
    {
      name: 'With and without the @',
      hypothesis: 'Dropping the @ from the pattern also removes addresses on domains that merely end in “gmail.com”.',
      caseId: 'look-alikes',
      before: REFERENCE,
      after: `select user_id, name, email
from users
where email not like '%gmail.com'
order by user_id;`,
      why: 'bo@notgmail.com matches \'%gmail.com\' but not \'%@gmail.com\', so it disappears from the second result.',
      conclusion: 'Put the @ in the pattern to anchor it to the whole domain.',
      changesResult: true,
    },
    {
      name: 'A new member on another provider',
      hypothesis: 'A member with an address outside gmail.com is added to the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into users (user_id, name, email) values (5, 'Femi', 'femi@proton.me')"],
      why: 'femi@proton.me does not end with @gmail.com, so NOT LIKE keeps it.',
      conclusion: 'The filter judges each row on its own address; nothing else changes.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A language-exchange club wants to see which members signed up with an email provider other than gmail.com, to plan how it sends newsletters.',
    statement: 'Return user_id, name and email for every member whose email does not end with @gmail.com. Any order is accepted.',
    objective: 'Use NOT LIKE with a leading wildcard to test how a text value ends, and anchor the pattern so look-alike domains are not caught.',
    assumptions: ['email is never NULL.', 'Addresses are stored in lower case. LIKE in PostgreSQL is case-sensitive (ILIKE is not).'],
    intuition: 'Read each address from the end: if it finishes with “@gmail.com”, skip it; otherwise list it.',
    construction: ['Select the three columns from users.', 'Write the pattern for “ends with @gmail.com”: \'%@gmail.com\'.', 'Negate it with NOT LIKE.', 'Check bo@notgmail.com by hand.'],
    processing: 'Logically: FROM users → WHERE keeps rows whose email does not match \'%@gmail.com\' → SELECT the three columns → ORDER BY user_id.',
    complexity: 'Each row tested once: O(n) comparisons; a leading % means an ordinary B-tree index on email cannot be used.',
    mistakes: ['Leaving out the %, which matches no address and lists everyone.', 'Leaving out the @, which also drops domains like notgmail.com.', 'Writing the pattern in double quotes.'],
    hints: ['What does % stand for in a LIKE pattern?', 'Which character makes “gmail.com” mean the whole domain?', 'How do you keep the rows that do NOT match a pattern?'],
    edgeCases: ['A domain that ends in “gmail.com” but is not gmail.com is listed.', 'gmail.co and gmail.com.br are listed.', 'Everyone on gmail.com: an empty result.'],
    postgresNotes: [
      'LIKE is case-sensitive in PostgreSQL; ILIKE is the case-insensitive form. In MySQL, LIKE follows the column’s collation, which is usually case-insensitive.',
      'PostgreSQL also offers right(), ends-with tests through regular expressions (~ and !~), and the starts_with() function for the opposite end.',
    ],
    practice: 'Count how many members use each email domain, taking the domain as the text after the @ (split_part(email, \'@\', 2)).',
  },
};
