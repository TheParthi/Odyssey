import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select string_agg(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' when power = 1 then 'X' else 'X^' || power end,
         '' order by power desc
       ) || '=0' as equation
from terms;`;

export const buildPolynomialEquation: SqlProblemDef = {
  id: 'build-polynomial-equation',
  title: 'Build the polynomial equation as text',
  catalogueIds: ['lc2118'],
  interpreted: false,
  area: 14,
  concepts: ['string_agg with ORDER BY inside the aggregate', 'CASE for the sign and the power', '|| concatenation and NULL', 'an aggregate with no GROUP BY returns one row'],
  tables: [
    {
      name: 'terms',
      meaning: 'The terms of one polynomial typed into a maths tutoring app, one row per power of X.',
      columns: [
        { name: 'power', type: 'integer', primaryKey: true, meaning: 'The power of X in this term, from 0 to 100.' },
        { name: 'factor', type: 'integer', meaning: 'The coefficient of the term, from -100 to 100 and never 0.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four terms stored out of order, with a power 1 term and a power 0 term: the result must be +3X^3-7X^2-5X+12=0, highest power first and every positive factor signed with +.',
      rows: {
        terms: [
          [1, -5],
          [3, 3],
          [0, 12],
          [2, -7],
        ],
      },
    },
    {
      id: 'extremes-and-gaps',
      name: 'Extreme powers and factors, missing powers',
      why: 'Power 100 with factor -100 leads with a minus sign, powers in between are simply absent, and the constant term is 1, so the result is -100X^100+1X^10+1=0 with no X for power 0.',
      rows: {
        terms: [
          [0, 1],
          [100, -100],
          [10, 1],
        ],
      },
    },
    {
      id: 'single-x-term',
      name: 'Only a power 1 term',
      why: 'A single term of power 1 must print as X with no ^1, giving -9X=0, and the one-row group must still be finished with =0.',
      rows: {
        terms: [[1, -9]],
      },
    },
    {
      id: 'no-terms',
      name: 'No terms',
      why: 'With no terms string_agg has nothing to join and returns NULL, and NULL || =0 stays NULL, so the single answer row holds NULL.',
      rows: { terms: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['equation'],
      rows: [['+3X^3-7X^2-5X+12=0']],
    },
    'extremes-and-gaps': {
      columns: ['equation'],
      rows: [['-100X^100+1X^10+1=0']],
    },
    'single-x-term': {
      columns: ['equation'],
      rows: [['-9X=0']],
    },
    'no-terms': {
      columns: ['equation'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts an aggregate that glues one text piece per term into a single string.',
      why: 'The answer is one string built from every row, which is what string aggregation does.',
      how: 'The sample’s four rows become four pieces such as +3X^3 and -5X, joined into one value.',
      alternatives: 'array_to_string(array_agg(... order by power desc), \'\') builds the same string through an array.',
      tradeoff: 'string_agg is the direct PostgreSQL tool; the array form is useful when the pieces are needed again.',
      when: 'Turning many rows into one line of text, such as a list, a path or a formula.',
    },
    {
      line: 2,
      what: 'Writes the sign of the term: + for a positive factor, - for a negative one.',
      why: 'Every term, the first included, must start with its sign, and factors are never 0.',
      how: 'Power 3 has factor 3, so it starts with +; power 2 has factor -7, so it starts with -.',
      alternatives: "Casting the factor to text gives the minus for free but then needs '+' added only for positives.",
      tradeoff: 'Writing the sign explicitly and then the absolute value treats both signs the same way.',
      when: 'Formatting signed numbers where positives must show a plus sign.',
    },
    {
      line: 3,
      what: 'Adds the size of the factor without its sign.',
      why: 'The sign was already written, so the number must not carry a second minus.',
      how: 'Factor -7 becomes 7, so the piece reads -7 so far; the integer is turned into text by ||.',
      alternatives: 'abs(factor)::text makes the conversion explicit.',
      tradeoff: 'PostgreSQL converts the integer automatically when it meets || with text, which keeps the line short.',
      when: 'Building a number into a string after its sign has been handled.',
    },
    {
      line: 4,
      what: 'Adds the X part: nothing for power 0, just X for power 1, and X^ plus the power otherwise.',
      why: 'The format drops X^0 and writes X^1 as plain X.',
      how: 'Power 0 with factor 12 becomes +12, power 1 becomes -5X, and power 3 becomes +3X^3.',
      alternatives: "A CASE on power with three WHEN branches works too; the else branch covers every power of 2 or more.",
      tradeoff: 'Three branches in one CASE cover every rule; forgetting power 1 is the common slip.',
      when: 'Formatting values that have special spellings for a few small cases.',
    },
    {
      line: 5,
      what: 'Uses no separator between pieces and orders them by power, highest first.',
      why: 'The equation lists terms in descending power, and each piece already starts with its sign.',
      how: 'Stored as powers 1, 3, 0, 2, the pieces are joined in the order 3, 2, 1, 0.',
      alternatives: 'Without ORDER BY the pieces come in whatever order rows are read, which is not guaranteed.',
      tradeoff: 'An ORDER BY inside the aggregate is the only reliable way to order the parts of a string.',
      when: 'Every string aggregation whose order means something.',
    },
    {
      line: 6,
      what: 'Ends the aggregate, appends =0, and names the result equation.',
      why: 'The equation sets the polynomial equal to zero.',
      how: 'The sample’s joined pieces +3X^3-7X^2-5X+12 become +3X^3-7X^2-5X+12=0.',
      alternatives: "concat(string_agg(...), '=0') also appends, but turns an empty table into '=0' instead of NULL.",
      tradeoff: '|| keeps NULL when there are no terms, which is the honest “no equation” result.',
      when: 'Appending fixed text to an aggregate result.',
    },
    {
      line: 7,
      what: 'Reads every term of the polynomial.',
      why: 'All the terms belong to the same single equation, so there is no grouping.',
      how: 'Four terms in the sample, stored in no particular order.',
      alternatives: 'With several polynomials in one table, GROUP BY a polynomial id would give one string each.',
      tradeoff: 'No GROUP BY means exactly one row comes back, even from an empty table.',
      when: 'Whole-table summaries that produce one value.',
    },
  ],
  alternatives: [
    {
      name: 'Through an ordered array',
      sql: `select array_to_string(array_agg(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' when power = 1 then 'X' else 'X^' || power end
         order by power desc
       ), '') || '=0' as equation
from terms;`,
      verdict: 'equivalent',
      explanation: 'array_agg collects the pieces in power order and array_to_string joins them; an empty table gives a NULL array and so a NULL result.',
      readability: 'One more function, but the array can be inspected on its own.',
      performance: 'The same single pass and sort.',
      prefer: 'string_agg for a single string; the array when the pieces are reused.',
    },
    {
      name: 'concat() instead of ||',
      sql: `select concat(string_agg(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' when power = 1 then 'X' else 'X^' || power end,
         '' order by power desc
       ), '=0') as equation
from terms;`,
      verdict: 'differs',
      differsOn: ['no-terms'],
      explanation: 'concat() treats NULL as empty text, so with no terms it returns =0 rather than NULL.',
      readability: 'Reads the same as the reference.',
      performance: 'The same.',
      prefer: 'Choose deliberately: || keeps “no equation” as NULL, concat() turns it into a bare =0.',
    },
  ],
  debugging: [
    {
      name: 'Writing X^1 for power 1',
      sql: `select string_agg(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' else 'X^' || power end,
         '' order by power desc
       ) || '=0' as equation
from terms;`,
      errorPattern: null,
      differsOn: ['sample', 'single-x-term'],
      what: 'No error, but power 1 terms print as -5X^1 instead of -5X.',
      where: 'The CASE has no branch for power = 1.',
      why: 'The format writes power 1 as plain X, and the else branch adds ^1.',
      diagnose: 'Look for ^1 in the output.',
      fix: "Add `when power = 1 then 'X'`.",
      prevent: 'List every special spelling in the format rules and give each its own branch.',
    },
    {
      name: 'MySQL GROUP_CONCAT',
      sql: `select group_concat(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' when power = 1 then 'X' else 'X^' || power end
         order by power desc separator ''
       ) || '=0' as equation
from terms;`,
      errorPattern: 'syntax error at or near "separator"',
      what: 'PostgreSQL refuses the statement.',
      where: '`group_concat(... separator \'\')`.',
      why: 'GROUP_CONCAT and its SEPARATOR keyword are MySQL only; PostgreSQL has string_agg(value, separator ORDER BY ...).',
      diagnose: 'A syntax error pointing at the word separator.',
      fix: "Write `string_agg(piece, '' order by power desc)`.",
      prevent: 'Translate GROUP_CONCAT to string_agg, passing the separator as the second argument.',
    },
  ],
  experiments: [
    {
      name: 'A new top term',
      hypothesis: 'Adding a power 4 term with factor 2 puts +2X^4 at the front of the equation.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into terms (power, factor) values (4, 2)'],
      why: 'The ORDER BY inside string_agg places the highest power first, wherever the row was stored.',
      conclusion: 'The string order comes from the aggregate’s ORDER BY, not from the order of insertion.',
      changesResult: true,
    },
    {
      name: 'Flip the order',
      hypothesis: 'Ordering by power ascending writes the same pieces in reverse.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select string_agg(
         case when factor > 0 then '+' else '-' end
         || abs(factor)
         || case when power = 0 then '' when power = 1 then 'X' else 'X^' || power end,
         '' order by power
       ) || '=0' as equation
from terms;`,
      why: 'The result becomes +12-5X-7X^2+3X^3=0: the same terms, lowest power first.',
      conclusion: 'The ORDER BY inside the aggregate alone decides the order of the parts.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A maths tutoring app stores the polynomial a student typed as one row per term, and needs to display it as a single equation string.',
    statement: 'terms lists power and factor for each term. Return one row with one column, equation: the terms from highest to lowest power, each written as its sign (+ or -), the absolute factor, then X^power, except that power 1 is written X and power 0 has no X at all; the string ends with =0.',
    objective: 'Format each row with CASE and ||, then join the pieces in a fixed order with string_agg.',
    assumptions: ['Factors are never 0.', 'Every term, including the first, carries its sign.', 'An empty table has no equation, so the answer is one row holding NULL.'],
    intuition: 'Turn each term into its own little piece of text, then glue the pieces together from the highest power down and add =0.',
    construction: ['Write the sign with CASE.', 'Add abs(factor).', 'Add the X part with CASE on power.', 'Join with string_agg ordered by power descending.', "Append '=0'."],
    processing: 'FROM terms → each row is formatted inside the aggregate → string_agg sorts the pieces by power and joins them → || appends =0 → one row.',
    complexity: 'One scan and one sort of the terms: O(n log n) with at most 101 terms.',
    mistakes: ['Writing X^1 or X^0 instead of X and nothing.', 'Forgetting the + sign on positive factors.', 'Using MySQL GROUP_CONCAT.', 'Leaving out the ORDER BY inside the aggregate.'],
    hints: ['What should power 1 and power 0 look like?', 'How do you write a minus sign only once for negative factors?', 'Where does the ORDER BY go to order pieces of one string?'],
    edgeCases: ['A power 1 term: X.', 'A power 0 term: no X.', 'Missing powers are simply absent.', 'No terms: NULL.'],
    postgresNotes: ['MySQL GROUP_CONCAT(x ORDER BY y SEPARATOR s) becomes string_agg(x, s ORDER BY y) in PostgreSQL.', 'MySQL IF() becomes CASE.', '|| with a NULL gives NULL, while concat() skips NULLs.'],
    practice: 'Write each term with a space around the sign, like 3X^3 - 7X^2 - 5X + 12 = 0, without a leading + on the first term.',
  },
};
