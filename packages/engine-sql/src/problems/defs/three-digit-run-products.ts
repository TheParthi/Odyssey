import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id, name
from products
where name ~ '(^|[^0-9])[0-9]{3}([^0-9]|$)'
order by product_id;`;

export const threeDigitRunProducts: SqlProblemDef = {
  id: 'three-digit-run-products',
  title: 'Products with a run of exactly three digits',
  catalogueIds: ['lc3415'],
  interpreted: false,
  area: 7,
  concepts: [
    'regular expressions with the ~ operator',
    'anchoring a match with ^, $ and a non-digit neighbour',
    'why LIKE cannot count digit runs in PostgreSQL',
  ],
  tables: [
    {
      name: 'products',
      meaning: 'An electronics shop’s catalogue, where many names carry a model or size number.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the product.' },
        { name: 'name', type: 'text', meaning: 'The product name as shown on the shelf label, which may include digits.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three-digit runs at the end, the start and in the middle with leading zeros qualify; runs of two, four and five digits do not.',
      rows: {
        products: [
          [1, 'Desk Lamp L450'],
          [2, 'Cable 2m'],
          [3, 'Router AX5400'],
          [4, '315 Notebook'],
          [5, 'Mug12oz'],
          [6, 'Fan-007-Mini'],
          [7, 'SSD 1024GB'],
        ],
      },
    },
    {
      id: 'run-boundaries',
      name: 'Where a run starts and stops',
      why: 'A name that is only three digits, letters in upper and lower case around a run, single digits split by letters, two separate runs of three, and runs of four or five that must be refused.',
      rows: {
        products: [
          [10, 'adapter999'],
          [11, 'X1Y2Z3'],
          [12, 'Pack 12 x 345'],
          [13, 'Code 12345'],
          [14, 'Serial 0001'],
          [15, 'MODEL777'],
          [16, '777'],
          [17, 'Kit 120 and 240'],
          [18, '1 2 3 Speaker'],
        ],
      },
    },
    {
      id: 'no-three-digit-runs',
      name: 'No name qualifies',
      why: 'Names with no digits, a two-digit size and a four-digit speed: none has a run of exactly three digits, so the answer is empty.',
      rows: {
        products: [
          [21, 'Pen'],
          [22, 'Tape 50m'],
          [23, 'Drill 18V 2000rpm'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'name'],
      rows: [[1, 'Desk Lamp L450'], [4, '315 Notebook'], [6, 'Fan-007-Mini']],
    },
    'run-boundaries': {
      columns: ['product_id', 'name'],
      rows: [[10, 'adapter999'], [12, 'Pack 12 x 345'], [15, 'MODEL777'], [16, '777'], [17, 'Kit 120 and 240']],
    },
    'no-three-digit-runs': {
      columns: ['product_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product number and its name for every qualifying product.',
      why: 'These are exactly the two columns the question asks for, unchanged.',
      how: 'In the sample the rows for products 1, 4 and 6 come out, for example (1, Desk Lamp L450).',
      alternatives: 'select * would give the same two columns here, but naming them protects against added columns.',
      tradeoff: 'Listing columns is a little longer and much clearer about the answer’s shape.',
      when: 'Any filter-only report over one table.',
    },
    {
      line: 2,
      what: 'Reads the products catalogue.',
      why: 'Every condition is about a single product name, so one table is enough.',
      how: 'The sample has seven products to test, from Desk Lamp L450 to SSD 1024GB.',
      alternatives: 'No join is needed; the digits live entirely in the name column.',
      tradeoff: 'A single-table scan is the cheapest possible plan for this question.',
      when: 'Pattern filters over a text column.',
    },
    {
      line: 3,
      what: 'Keeps names containing three digits that have a non-digit or the edge of the name on both sides.',
      why: 'Just [0-9]{3} would also match inside 5400 or 1024; the neighbours make sure the run is exactly three long.',
      how: 'In L450 the digits are preceded by L and followed by the end; in AX5400 every three digits touch a fourth, so it fails.',
      alternatives: 'The same pattern with \\D and \\d, or a LIKE-free regexp_count, express the same rule.',
      tradeoff: 'The bracket form is portable and readable; the \\d form is shorter but easier to mistype in strings.',
      when: 'Matching a run of an exact length inside longer text.',
    },
    {
      line: 4,
      what: 'Lists qualifying products by catalogue number and ends the statement.',
      why: 'The question asks for ascending product_id order.',
      how: 'Products 1, 4 and 6 come out in that order in the sample.',
      alternatives: 'ORDER BY 1 sorts by the first selected column, the same thing written shorter.',
      tradeoff: 'Naming the column survives a later change to the select list.',
      when: 'Any list with a required order.',
    },
  ],
  alternatives: [
    {
      name: 'Shorthand digit classes',
      sql: `select product_id, name
from products
where name ~ '(^|\\D)\\d{3}(\\D|$)'
order by product_id;`,
      verdict: 'equivalent',
      explanation: 'In PostgreSQL regular expressions \\d means a digit and \\D a non-digit, so this is the same rule as [0-9] and [^0-9].',
      readability: 'Shorter, but the backslashes are easy to lose when the query is pasted into code.',
      performance: 'The same regular expression work.',
      prefer: 'Either; the bracket form is clearer to beginners.',
    },
    {
      name: 'Any three digits in a row',
      sql: `select product_id, name
from products
where name ~ '[0-9]{3}'
order by product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'run-boundaries', 'no-three-digit-runs'],
      explanation: 'Without the neighbour checks, any three digits inside a longer run also match, so Router AX5400, SSD 1024GB and Drill 18V 2000rpm wrongly qualify.',
      readability: 'Looks like the obvious answer, which is why it is tempting.',
      performance: 'Marginally simpler pattern.',
      prefer: 'The reference: the question wants runs of exactly three.',
    },
  ],
  debugging: [
    {
      name: 'MySQL REGEXP keyword',
      sql: `select product_id, name
from products
where name regexp '(^|[^0-9])[0-9]{3}([^0-9]|$)'
order by product_id;`,
      errorPattern: 'syntax error at or near "regexp"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The word `regexp` in the WHERE clause.',
      why: 'REGEXP and RLIKE are MySQL operators; PostgreSQL writes a regular-expression match as ~ (or ~* to ignore case).',
      diagnose: 'A syntax error pointing straight at regexp.',
      fix: 'Replace `regexp` with `~`.',
      prevent: 'Learn PostgreSQL’s match operators: ~, ~*, !~ and !~*.',
    },
    {
      name: 'Character ranges inside LIKE',
      sql: `select product_id, name
from products
where name like '%[0-9][0-9][0-9]%'
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'run-boundaries'],
      what: 'No error, but nothing is returned at all.',
      where: 'The LIKE pattern with square brackets.',
      why: 'PostgreSQL’s LIKE only knows % and _; the brackets are matched as literal characters, and no name contains the text “[0-9]”.',
      diagnose: 'A query that should clearly find something returns zero rows.',
      fix: 'Use a regular expression with ~ for character classes.',
      prevent: 'Use LIKE only for simple wildcards; anything with classes or counts needs ~.',
    },
    {
      name: 'Requiring a non-digit on both sides',
      sql: `select product_id, name
from products
where name ~ '[^0-9][0-9]{3}[^0-9]'
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'run-boundaries'],
      what: 'No error, but runs at the very start or end of a name are missed, such as 315 Notebook and Desk Lamp L450.',
      where: 'The neighbour classes have no ^ or $ alternative.',
      why: '[^0-9] must match an actual character, and there is none before the first or after the last one.',
      diagnose: 'Test names that begin or end with the digits.',
      fix: 'Allow the edge of the string: (^|[^0-9]) and ([^0-9]|$).',
      prevent: 'Whenever a pattern checks neighbours, ask what happens at the start and end of the text.',
    },
  ],
  experiments: [
    {
      name: 'Lengthen the lamp’s model number',
      hypothesis: 'Renaming product 1 to Desk Lamp L4500 turns its run into four digits, so it drops out.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update products set name = 'Desk Lamp L4500' where product_id = 1"],
      changesResult: true,
      why: 'Every three-digit window in 4500 now touches a fourth digit, so the neighbour checks fail.',
      conclusion: 'The pattern counts the whole run, not just whether three digits appear.',
    },
    {
      name: 'Ignore letter case',
      hypothesis: 'Switching ~ to the case-insensitive ~* changes nothing, because digits have no case.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select product_id, name
from products
where name ~* '(^|[^0-9])[0-9]{3}([^0-9]|$)'
order by product_id;`,
      changesResult: false,
      why: 'Only digits and non-digits are tested; upper and lower case letters are both non-digits either way.',
      conclusion: 'Case sensitivity matters for letter patterns, not for this digit rule.',
    },
  ],
  teaching: {
    scenario: 'An electronics shop is tidying its catalogue and wants every product whose name carries a three-digit model or size code, without picking up longer serial numbers.',
    statement: 'From products(product_id, name), return product_id and name of every product whose name contains a run of exactly three consecutive digits, meaning the three digits are not part of a longer run of digits. Order by product_id ascending.',
    objective: 'Write a regular expression that matches a run of an exact length by checking what sits on either side of it.',
    assumptions: [
      'A name qualifies when at least one run is exactly three digits long; the data here avoids names that mix such a run with a longer one.',
      'Only the ASCII digits 0 to 9 count as digits.',
      'Leading zeros count: 007 is a run of three digits.',
    ],
    intuition: 'Three digits in a row are not enough; the character before them must not be a digit (or there is none) and the character after them must not be a digit (or there is none).',
    construction: [
      'Match three digits with [0-9]{3}.',
      'In front, allow the start of the name or one non-digit: (^|[^0-9]).',
      'Behind, allow one non-digit or the end of the name: ([^0-9]|$).',
      'Filter products with ~ and sort by product_id.',
    ],
    processing: 'FROM products → WHERE name ~ pattern (tested per row) → SELECT product_id, name → ORDER BY product_id.',
    complexity: 'One scan with a regular-expression test per name: O(n × name length).',
    mistakes: [
      'Matching [0-9]{3} alone, which also hits longer runs.',
      'Forgetting the start and end of the name as valid neighbours.',
      'Using LIKE with brackets, which PostgreSQL treats as literal characters.',
      'Writing MySQL’s REGEXP keyword.',
    ],
    hints: [
      'What must the character just before the three digits be?',
      'What if the digits are the first thing in the name?',
      'Which PostgreSQL operator runs a regular expression?',
    ],
    edgeCases: [
      'A name made of only three digits.',
      'Digits at the very start or end.',
      'Runs of four or five digits: excluded.',
      'Single digits separated by letters or spaces: excluded.',
      'Upper- and lower-case letters next to the run: no effect.',
    ],
    postgresNotes: [
      'MySQL’s REGEXP and RLIKE become ~ in PostgreSQL, and ~* for a case-insensitive match.',
      'PostgreSQL’s LIKE is case-sensitive and supports only % and _; ILIKE ignores case.',
      'Inside PostgreSQL regular expressions \\d and \\D are digit and non-digit shorthands.',
    ],
    practice: 'Change the query to find products whose name has a run of exactly four digits, and check that 2000rpm now qualifies.',
  },
};
