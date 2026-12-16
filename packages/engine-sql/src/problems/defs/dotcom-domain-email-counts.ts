import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select split_part(e.email, '@', 2) as email_domain,
       count(*) as count
from emails e
where e.email like '%.com'
group by split_part(e.email, '@', 2)
order by email_domain;`;

export const dotcomDomainEmailCounts: SqlProblemDef = {
  id: 'dotcom-domain-email-counts',
  title: 'How many addresses use each .com domain',
  catalogueIds: ['lc3059'],
  interpreted: false,
  area: 10,
  concepts: ['split_part to take the text after @', 'LIKE with a leading % to test an ending', 'GROUP BY an expression', 'LIKE is case-sensitive in PostgreSQL'],
  tables: [
    {
      name: 'emails',
      meaning: 'Contact addresses collected by a community radio station’s newsletter sign-up form. Addresses are stored in lower case.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Sign-up number.' },
        { name: 'email', type: 'text', meaning: 'The email address, in lower case, of the form local-part@domain.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three addresses at zohomail.com and two at fastpost.com are counted; the .ac.in, .edu and .io addresses are left out because their domains do not end in .com.',
      rows: {
        emails: [
          [1, 'ravi.k@zohomail.com'],
          [2, 'meena@campus.ac.in'],
          [3, 'tharun@zohomail.com'],
          [4, 'li.wei@fastpost.com'],
          [5, 'olu@uni.edu'],
          [6, 'sana@fastpost.com'],
          [7, 'priya@zohomail.com'],
          [8, 'dev@notes.io'],
        ],
      },
    },
    {
      id: 'look-alike-endings',
      name: 'Endings that only look like .com',
      why: 'mail.telecom ends in com without the dot, shop.com.au contains .com in the middle, and a.com@inbox.org has .com in its local part; none count. sub.radio.com counts once under its full domain.',
      rows: {
        emails: [
          [11, 'kavin@mail.telecom'],
          [12, 'joy@shop.com.au'],
          [13, 'a.com@inbox.org'],
          [14, 'host@sub.radio.com'],
          [15, 'anu@zohomail.com'],
        ],
      },
    },
    {
      id: 'no-dotcom',
      name: 'No .com addresses',
      why: 'Every address ends in .org, .in or .edu, so there is nothing to count and the correct answer is empty.',
      rows: {
        emails: [
          [21, 'lena@charity.org'],
          [22, 'raj@iitm.ac.in'],
          [23, 'bo@state.edu'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['email_domain', 'count'],
      rows: [['fastpost.com', 2], ['zohomail.com', 3]],
    },
    'look-alike-endings': {
      columns: ['email_domain', 'count'],
      rows: [['sub.radio.com', 1], ['zohomail.com', 1]],
    },
    'no-dotcom': {
      columns: ['email_domain', 'count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Takes the domain: everything after the @ sign in each address.',
      why: 'The answer is grouped and labelled by domain, not by full address.',
      how: "split_part('ravi.k@zohomail.com', '@', 2) returns 'zohomail.com', the second piece after splitting on @.",
      alternatives: "substring(e.email from position('@' in e.email) + 1) cuts after the @ by position instead.",
      tradeoff: 'split_part is short and clear, but assumes exactly one @ per address as real addresses have.',
      when: 'Pulling one delimited piece out of a text value: domains, file extensions, codes.',
    },
    {
      line: 2,
      what: 'Counts the addresses in each domain group and names the column count.',
      why: 'The question asks how many addresses belong to each .com domain.',
      how: 'The zohomail.com group holds sign-ups 1, 3 and 7, so its count is 3.',
      alternatives: 'count(e.id) or count(e.email) give the same number because neither column is ever NULL.',
      tradeoff: 'count(*) counts rows outright and does not depend on any column being non-NULL.',
      when: 'Counting members of every group after a GROUP BY.',
    },
    {
      line: 3,
      what: 'Reads every sign-up address, calling the table e.',
      why: 'All addresses are candidates before the .com filter is applied.',
      how: 'The sample has eight addresses, five of which end in .com.',
      alternatives: 'There is only one table, so no join or second source is involved here.',
      tradeoff: 'A short alias keeps the repeated split_part expressions compact and readable.',
      when: 'Every single-table query that is filtered and then grouped.',
    },
    {
      line: 4,
      what: 'Keeps only the addresses whose last four characters are .com.',
      why: 'Only domains ending in .com are reported; the dot stops look-alikes such as telecom.',
      how: "'%.com' matches 'li.wei@fastpost.com' but not 'dev@notes.io' or 'kavin@mail.telecom'.",
      alternatives: "right(e.email, 4) = '.com' or the regular expression e.email ~ '\\.com$' test the same ending.",
      tradeoff: 'LIKE is the most familiar; a regex is stricter to write but more flexible for other rules.',
      when: 'Filtering text by a fixed suffix or prefix.',
    },
    {
      line: 5,
      what: 'Makes one group per domain, using the same expression as the select list.',
      why: 'Every non-aggregated value in the SELECT must come from the GROUP BY in PostgreSQL.',
      how: 'fastpost.com collects sign-ups 4 and 6; zohomail.com collects 1, 3 and 7.',
      alternatives: 'GROUP BY 1 or GROUP BY email_domain refer to the select-list column by position or by alias.',
      tradeoff: 'Repeating the expression is the most portable and makes the grouping key explicit.',
      when: 'Grouping by a computed value rather than a stored column.',
    },
    {
      line: 6,
      what: 'Sorts the domains alphabetically and ends the statement.',
      why: 'The question asks for the domains in ascending order, and each domain appears once.',
      how: 'fastpost.com sorts before zohomail.com because f comes before z.',
      alternatives: 'ORDER BY 1 sorts by the first column position and gives the same order.',
      tradeoff: 'Sorting by the alias reads well and is allowed in ORDER BY, unlike in WHERE.',
      when: 'Presenting a list of named groups for a person to scan.',
    },
  ],
  alternatives: [
    {
      name: 'Regular expression capture after the @',
      sql: `select substring(e.email from '@(.*)$') as email_domain,
       count(*) as count
from emails e
where e.email ~ '\\.com$'
group by substring(e.email from '@(.*)$')
order by email_domain;`,
      verdict: 'equivalent',
      explanation: 'substring with a pattern returns the captured group, here everything after the @, and ~ tests the ending with an anchored regular expression.',
      readability: 'Compact for readers who know regular expressions; cryptic for those who do not.',
      performance: 'Regular expressions cost a little more per row than split_part and LIKE.',
      prefer: 'The reference for clarity; regex when the rule grows more complex than one suffix.',
    },
    {
      name: 'Ending in com without the dot',
      sql: `select split_part(e.email, '@', 2) as email_domain,
       count(*) as count
from emails e
where e.email like '%com'
group by split_part(e.email, '@', 2)
order by email_domain;`,
      verdict: 'differs',
      differsOn: ['look-alike-endings'],
      explanation: "Without the dot the pattern also accepts mail.telecom, whose domain merely ends in the letters com.",
      readability: 'Looks almost identical, which is why the missing dot is easy to miss.',
      performance: 'Identical cost; only the rows that pass the filter differ.',
      prefer: 'The reference: the dot is part of the rule.',
    },
  ],
  debugging: [
    {
      name: 'MySQL SUBSTRING_INDEX',
      sql: `select substring_index(e.email, '@', -1) as email_domain,
       count(*) as count
from emails e
where e.email like '%.com'
group by 1
order by 1;`,
      errorPattern: 'function substring_index\\(text, unknown, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement and names the missing function.',
      where: 'substring_index(e.email, \'@\', -1) in the select list.',
      why: 'SUBSTRING_INDEX is a MySQL function; PostgreSQL has split_part and substring instead.',
      diagnose: 'The error says function substring_index(text, unknown, integer) does not exist.',
      fix: "Use split_part(e.email, '@', 2) to take the piece after the @.",
      prevent: 'Check the PostgreSQL string-function list before porting MySQL string tricks.',
    },
    {
      name: '.com anywhere instead of at the end',
      sql: `select split_part(e.email, '@', 2) as email_domain,
       count(*) as count
from emails e
where e.email like '%.com%'
group by split_part(e.email, '@', 2)
order by email_domain;`,
      errorPattern: null,
      differsOn: ['look-alike-endings'],
      what: 'No error, but shop.com.au and inbox.org appear in the result.',
      where: "The trailing % in '%.com%' lets anything follow .com.",
      why: 'A % on both sides tests for .com anywhere, including the middle of a domain or in the local part.',
      diagnose: 'Look for domains in the output that do not end in .com.',
      fix: "Drop the trailing % so the pattern is '%.com'.",
      prevent: 'Write a test row whose text contains the pattern in the middle, and check it is excluded.',
    },
  ],
  experiments: [
    {
      name: 'An address typed in capitals',
      hypothesis: 'Adding NEHA@FASTPOST.COM might raise fastpost.com to 3, but LIKE is case-sensitive.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into emails (id, email) values (9, 'NEHA@FASTPOST.COM')"],
      why: "'%.com' does not match '.COM' in PostgreSQL, so the new row is filtered out and nothing changes.",
      conclusion: 'The table promises lower case; if it did not, lower(e.email) or ILIKE would be needed.',
      changesResult: false,
    },
    {
      name: 'One more fastpost.com sign-up',
      hypothesis: 'A new lower-case address at fastpost.com raises that domain’s count from 2 to 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into emails (id, email) values (9, 'arun@fastpost.com')"],
      why: 'The new row passes the .com filter and joins the fastpost.com group.',
      conclusion: 'Counts follow the rows directly; no other domain is affected.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A community radio station collects newsletter sign-ups and wants to know which commercial .com mail providers its listeners use most.',
    statement: 'For every domain that ends in .com, return the domain as email_domain and the number of addresses with that domain as count, ordered by email_domain ascending.',
    objective: 'Extract part of a string, filter on its ending, and group by the computed value.',
    assumptions: ['Every address contains exactly one @.', 'Addresses are stored in lower case, so no case folding is needed.', 'A domain counts only when the address ends with the four characters .com.'],
    intuition: 'Cut each address at the @, keep the ones ending in .com, then count how many share each right-hand part.',
    construction: ['Read all addresses.', "Keep those matching '%.com'.", "Compute split_part(email, '@', 2) as the domain.", 'Group by the domain and count.', 'Sort by domain.'],
    processing: 'FROM emails → WHERE email LIKE \'%.com\' → GROUP BY the domain expression → count(*) → SELECT → ORDER BY email_domain.',
    complexity: 'One scan with a cheap string test per row, then a grouping step: about O(n log n) with the sort.',
    mistakes: ["Forgetting the dot, so '%com' accepts telecom.", "Using '%.com%', which accepts .com in the middle.", 'Porting MySQL SUBSTRING_INDEX directly.'],
    hints: ['Which function splits a string on a delimiter in PostgreSQL?', 'What does the % at the start of a LIKE pattern mean?', 'Should .com.au count?'],
    edgeCases: ['A domain that ends in com but not .com.', '.com in the middle of the domain or in the local part.', 'A subdomain such as sub.radio.com.', 'No .com addresses: empty.'],
    postgresNotes: ['MySQL SUBSTRING_INDEX(email, \'@\', -1) becomes split_part(email, \'@\', 2) or substring(email from \'@(.*)$\') in PostgreSQL.', 'LIKE is case-sensitive in PostgreSQL but usually not in MySQL; use ILIKE or lower() when case may vary.'],
    practice: 'Also report, for each .com domain, the shortest local part (the text before the @) seen at that domain.',
  },
};
