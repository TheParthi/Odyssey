import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.symbol as metal, n.symbol as nonmetal
from elements m
cross join elements n
where m.type = 'Metal'
  and n.type = 'Nonmetal'
order by m.symbol, n.symbol;`;

export const metalNonmetalBondPairs: SqlProblemDef = {
  id: 'metal-nonmetal-bond-pairs',
  title: 'Every metal and nonmetal that can bond',
  catalogueIds: ['lc2480'],
  interpreted: false,
  area: 11,
  concepts: [
    'CROSS JOIN pairs every row with every row',
    'a self-join gives each copy its own role',
    'filtering each side of a pair separately',
  ],
  tables: [
    {
      name: 'elements',
      meaning: 'Chemical elements stocked in a school laboratory’s teaching kit; one row per element.',
      columns: [
        { name: 'symbol', type: 'text', primaryKey: true, meaning: 'The element’s chemical symbol, unique for each element.' },
        { name: 'type', type: 'text', meaning: "The element’s family: 'Metal', 'Nonmetal' or 'Noble'." },
        { name: 'electrons', type: 'integer', meaning: 'Electrons a metal can give or a nonmetal needs; 0 for a noble gas.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three metals, three nonmetals and two noble gases: the nine metal–nonmetal pairs must appear and the noble gases must not.',
      rows: {
        elements: [
          ['K', 'Metal', 1],
          ['Mg', 'Metal', 2],
          ['Al', 'Metal', 3],
          ['F', 'Nonmetal', 1],
          ['S', 'Nonmetal', 2],
          ['P', 'Nonmetal', 3],
          ['Ne', 'Noble', 0],
          ['Kr', 'Noble', 0],
        ],
      },
    },
    {
      id: 'one-metal',
      name: 'A single metal',
      why: 'Lithium is the only metal, so it pairs with each of the three nonmetals once; xenon is a noble gas and must not appear on either side.',
      rows: {
        elements: [
          ['Li', 'Metal', 1],
          ['Br', 'Nonmetal', 1],
          ['I', 'Nonmetal', 1],
          ['Se', 'Nonmetal', 2],
          ['Xe', 'Noble', 0],
        ],
      },
    },
    {
      id: 'no-metals',
      name: 'No metals in the kit',
      why: 'With only nonmetals and a noble gas there is no metal to bond with, so the answer is empty.',
      rows: {
        elements: [
          ['C', 'Nonmetal', 4],
          ['N', 'Nonmetal', 3],
          ['Rn', 'Noble', 0],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['metal', 'nonmetal'],
      rows: [['Al', 'F'], ['Al', 'P'], ['Al', 'S'], ['K', 'F'], ['K', 'P'], ['K', 'S'], ['Mg', 'F'], ['Mg', 'P'], ['Mg', 'S']],
    },
    'one-metal': {
      columns: ['metal', 'nonmetal'],
      rows: [['Li', 'Br'], ['Li', 'I'], ['Li', 'Se']],
    },
    'no-metals': {
      columns: ['metal', 'nonmetal'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the metal’s symbol and the nonmetal’s symbol of each pair.',
      why: 'The answer names both partners of every possible bond, in two labelled columns.',
      how: 'The pair (K, F) is printed with K under metal and F under nonmetal.',
      alternatives: 'Concatenating them as K–F would lose the column structure the question asks for.',
      tradeoff: 'Two aliases make it obvious which copy of the table plays which role.',
      when: 'Any self-join where the two copies play different parts.',
    },
    {
      line: 2,
      what: 'Reads the elements once for the metal side, calling this copy m.',
      why: 'The same table must supply both partners, so it is read twice under two names.',
      how: 'In the sample, m runs over all eight elements before the filter keeps K, Mg and Al.',
      alternatives: 'A subquery listing only metals could replace this copy of the table.',
      tradeoff: 'Two plain copies plus WHERE is shortest and the easiest to trace.',
      when: 'Pairing rows of one table with each other.',
    },
    {
      line: 3,
      what: 'Pairs every element with every element, calling the second copy n.',
      why: 'A bond can form between any metal and any nonmetal, so every combination must be considered.',
      how: 'Eight elements times eight elements gives 64 candidate pairs in the sample.',
      alternatives: 'The comma form `from elements m, elements n` means the same cross join.',
      tradeoff: 'CROSS JOIN states the intent; the comma form is older and easy to confuse with a forgotten join condition.',
      when: 'Every “all combinations” question: schedules, matchups, pairings.',
    },
    {
      line: 4,
      what: 'Keeps only pairs whose first element is a metal.',
      why: 'The first column of the answer is reserved for the metal partner.',
      how: 'Of the 64 sample pairs, the 24 whose m side is K, Mg or Al survive this test.',
      alternatives: "Writing m.type in ('Metal') or comparing case-insensitively with lower() works the same here.",
      tradeoff: 'An exact comparison relies on the stored spelling being consistent, which the family list guarantees.',
      when: 'Assigning a role to one side of a self-join.',
    },
    {
      line: 5,
      what: 'Keeps only pairs whose second element is a nonmetal.',
      why: 'The other partner must be a nonmetal; noble gases never bond and metals do not pair with metals.',
      how: 'Of the 24 metal-first pairs, the 9 whose n side is F, S or P remain.',
      alternatives: "n.type <> 'Metal' would wrongly let the noble gases Ne and Kr through.",
      tradeoff: 'Naming the wanted family is safer than excluding the unwanted one.',
      when: 'Filtering the second role of a pairing.',
    },
    {
      line: 6,
      what: 'Sorts the pairs by metal and then by nonmetal, and ends the statement.',
      why: 'Any order is accepted; a stable order makes the nine pairs easy to read.',
      how: 'Al’s three pairs come first, then K’s, then Mg’s, each sorted by the nonmetal’s symbol.',
      alternatives: 'Ordering by electrons would group partners with matching charges together.',
      tradeoff: 'Alphabetical order is neutral; a chemistry view might prefer grouping by electrons.',
      when: 'Presenting a combination list where the question leaves the order open.',
    },
  ],
  alternatives: [
    {
      name: 'Comma join',
      sql: `select m.symbol as metal, n.symbol as nonmetal
from elements m, elements n
where m.type = 'Metal'
  and n.type = 'Nonmetal'
order by m.symbol, n.symbol;`,
      verdict: 'equivalent',
      explanation: 'Listing two tables with a comma is the older spelling of a cross join; the WHERE filters are the same.',
      readability: 'Shorter, but the absence of a join condition looks like a mistake to a reader.',
      performance: 'Identical: PostgreSQL plans both the same way.',
      prefer: 'CROSS JOIN, because it says on purpose that every combination is wanted.',
    },
    {
      name: 'Everything that is not a metal',
      sql: `select m.symbol as metal, n.symbol as nonmetal
from elements m
cross join elements n
where m.type = 'Metal'
  and n.type <> 'Metal'
order by m.symbol, n.symbol;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-metal'],
      explanation: 'Excluding metals instead of naming nonmetals lets noble gases in as partners: (K, Ne), (Li, Xe) and so on.',
      readability: 'Looks equivalent because there are only three families.',
      performance: 'The same cost.',
      prefer: 'The reference: noble gases do not bond.',
    },
  ],
  debugging: [
    {
      name: 'Double-quoted family names',
      sql: `select m.symbol as metal, n.symbol as nonmetal
from elements m
cross join elements n
where m.type = "Metal"
  and n.type = "Nonmetal";`,
      errorPattern: 'column "Metal" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Metal"` and `"Nonmetal"` in the WHERE clause.',
      why: 'In PostgreSQL double quotes name a column or table; text values need single quotes. MySQL accepts both.',
      diagnose: 'The error says column "Metal" does not exist although Metal is a value, not a column.',
      fix: "Use single quotes: `m.type = 'Metal'`.",
      prevent: 'Single quotes for strings, double quotes only for identifiers, in every PostgreSQL query.',
    },
    {
      name: 'OR instead of AND',
      sql: `select m.symbol as metal, n.symbol as nonmetal
from elements m
cross join elements n
where m.type = 'Metal'
   or n.type = 'Nonmetal'
order by m.symbol, n.symbol;`,
      errorPattern: null,
      differsOn: ['sample', 'one-metal', 'no-metals'],
      what: 'No error, but the result is full of impossible pairs such as (K, K) and (Ne, F).',
      where: 'The OR joining the two conditions.',
      why: 'A pair must satisfy both roles at once; OR keeps a pair if either side alone fits.',
      diagnose: 'Look for a metal in the nonmetal column or a noble gas in the metal column.',
      fix: 'Join the two conditions with AND.',
      prevent: 'When each side of a pair has its own requirement, both requirements must hold together.',
    },
  ],
  experiments: [
    {
      name: 'Add a fourth metal',
      hypothesis: 'Adding calcium adds three new pairs, one with each nonmetal.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into elements (symbol, type, electrons) values ('Ca', 'Metal', 2)"],
      changesResult: true,
      why: 'The cross join pairs the new metal with all three nonmetals, so the answer grows from 9 to 12 pairs.',
      conclusion: 'The answer size is metals × nonmetals; one more metal adds one pair per nonmetal.',
    },
    {
      name: 'DISTINCT changes nothing',
      hypothesis: 'Adding DISTINCT leaves the pairs unchanged, because symbol is the key and every pair is already unique.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct m.symbol as metal, n.symbol as nonmetal
from elements m
cross join elements n
where m.type = 'Metal'
  and n.type = 'Nonmetal'
order by m.symbol, n.symbol;`,
      changesResult: false,
      why: 'Each metal appears once on the left and each nonmetal once on the right, so no pair can repeat.',
      conclusion: 'DISTINCT is only needed when the inputs can repeat; here the primary key already prevents it.',
    },
  ],
  teaching: {
    scenario: 'A school chemistry teacher wants a worksheet listing every pair of elements in the lab kit that can form an ionic bond, which happens between any metal and any nonmetal.',
    statement: 'Return every pair of a metal and a nonmetal from elements, as two columns metal and nonmetal holding their symbols. Noble gases never bond. Any order is accepted.',
    objective: 'Use a CROSS JOIN of a table with itself and give each copy its own role with a filter.',
    assumptions: [
      "type is always exactly 'Metal', 'Nonmetal' or 'Noble'.",
      'The electrons column does not affect whether a bond is listed.',
    ],
    intuition: 'Write the table twice, side by side, so every element meets every element; then keep only the meetings where the left one is a metal and the right one is a nonmetal.',
    construction: [
      'Read elements as m.',
      'CROSS JOIN elements as n.',
      "Keep pairs where m.type = 'Metal'.",
      "And where n.type = 'Nonmetal'.",
      'Select the two symbols with the names metal and nonmetal.',
    ],
    processing: 'FROM elements m CROSS JOIN elements n (every pair) → WHERE both roles fit → SELECT two symbols → ORDER BY.',
    complexity: 'The cross join builds n² candidate pairs before filtering; filtering each side first would leave metals × nonmetals.',
    mistakes: [
      'Joining the conditions with OR.',
      'Writing n.type <> \'Metal\', which lets noble gases in.',
      'Double-quoting the family names.',
    ],
    hints: [
      'How can a table be paired with itself?',
      'Which copy should hold the metal, and which the nonmetal?',
      'What should happen to the noble gases?',
    ],
    edgeCases: [
      'No metals or no nonmetals: empty answer.',
      'A single metal pairs with every nonmetal.',
      'Noble gases appear on neither side.',
    ],
    postgresNotes: [
      'MySQL ENUM columns become text in PostgreSQL, optionally with a CHECK constraint or a CREATE TYPE … AS ENUM.',
      'PostgreSQL reads "Metal" in double quotes as a column name; text values need single quotes.',
    ],
    practice: 'Also list, for each metal, how many nonmetals have exactly the same electrons value, so the charges balance one-to-one.',
  },
};
